/**
 * Context menu registration and workflow orchestration
 */

import { notebookmlService } from "./notebookmlService";
import {
  showNotebookSelection,
  showProgress,
  showSuccess,
  showError,
  showLoginPrompt,
  showServerError,
  BatchProgressIndicator,
} from "./dialogs";

declare const Zotero: any;

const MENU_ITEM_ID = "notebooklm-export-menuitem";

/**
 * Register "Add to NotebookLM" in the item right-click context menu.
 * Uses direct DOM injection into #zotero-itemmenu, which is the standard
 * approach for Zotero 8 plugins and avoids Fluent localisation setup.
 *
 * Called from init() and retried automatically if the window isn't ready yet.
 */
export function registerContextMenu(): void {
  if (!tryInjectMenuItem()) {
    // Window or menu element not available yet — poll until it is.
    let attempts = 0;
    const MAX_ATTEMPTS = 100; // 10 seconds at 100 ms intervals
    const intervalId = setInterval(() => {
      attempts++;
      if (tryInjectMenuItem() || attempts >= MAX_ATTEMPTS) {
        clearInterval(intervalId);
        if (attempts >= MAX_ATTEMPTS) {
          Zotero.logError("NotebookLM: gave up waiting for #zotero-itemmenu");
        }
      }
    }, 100);
  }
}

/**
 * Attempt a single injection; returns true on success.
 */
function tryInjectMenuItem(): boolean {
  const win = Zotero.getMainWindow();
  if (!win) return false;

  const doc = win.document;
  const menu = doc.getElementById("zotero-itemmenu");
  if (!menu) return false;

  // Guard against double-registration (e.g. multiple windows).
  if (doc.getElementById(MENU_ITEM_ID)) return true;

  const menuitem = doc.createXULElement("menuitem");
  menuitem.id = MENU_ITEM_ID;
  menuitem.setAttribute("label", "Add to NotebookLM");
  menuitem.addEventListener("command", () => {
    handleExportToNotebookLM();
  });

  menu.appendChild(menuitem);
  Zotero.debug("NotebookLM: menu item registered in #zotero-itemmenu");
  return true;
}

/**
 * Remove the menu item when the plugin is disabled or uninstalled.
 */
export function unregisterContextMenu(): void {
  Zotero.getMainWindow()
    ?.document.getElementById(MENU_ITEM_ID)
    ?.remove();
}

/**
 * Extract URLs from selected Zotero items
 */
function extractUrlsFromItems(items: any[]): Array<{ url: string; title: string }> {
  const urls: Array<{ url: string; title: string }> = [];

  for (const item of items) {
    try {
      // Get URL field
      const url = item.getField("url");
      if (url && url.trim()) {
        const title = item.getField("title") || url;
        urls.push({ url: url.trim(), title });
      }
    } catch (error) {
      console.error("Error extracting URL from item:", error);
    }
  }

  return urls;
}

/**
 * Validate URLs are well-formed
 */
function validateUrl(url: string): boolean {
  try {
    const urlObj = new URL(url);
    return urlObj.protocol === "http:" || urlObj.protocol === "https:";
  } catch {
    return false;
  }
}

/**
 * Main handler for "Add to NotebookLM" context menu action
 */
async function handleExportToNotebookLM(): Promise<void> {
  try {
    // Step 1: Get selected items
    const zoteroPane = Zotero.getActiveZoteroPane();
    if (!zoteroPane) {
      showError("Error", "No active Zotero pane found");
      return;
    }

    const items = zoteroPane.getSelectedItems();
    if (!items || items.length === 0) {
      showError("No Items Selected", "Please select one or more items to export");
      return;
    }

    // Step 2: Extract URLs from items
    const urlsData = extractUrlsFromItems(items);

    if (urlsData.length === 0) {
      showError(
        "No URLs Found",
        "None of the selected items have URLs. Please add URLs to the items first."
      );
      return;
    }

    // Validate URLs
    const validUrls = urlsData.filter((data) => validateUrl(data.url));
    if (validUrls.length === 0) {
      showError(
        "Invalid URLs",
        "None of the URLs are valid. Please check the URL fields in your items."
      );
      return;
    }

    if (validUrls.length < urlsData.length) {
      const invalidCount = urlsData.length - validUrls.length;
      console.warn(`Skipping ${invalidCount} invalid URLs`);
    }

    // Step 3: Check server is running
    showProgress("Connecting to NotebookLM server...");

    const isRunning = await notebookmlService.isServerRunning();
    if (!isRunning) {
      showServerError(
        "The NotebookLM server is not running. Please start it with:\n\ncd python && uvicorn server:app --port 5847"
      );
      return;
    }

    // Step 4: Check authentication status
    const authStatus = await notebookmlService.getAuthStatus();

    if (!authStatus.authenticated) {
      // Prompt user to login
      const shouldLogin = showLoginPrompt();
      if (!shouldLogin) {
        return;
      }

      showProgress("Opening browser for login...");

      try {
        await notebookmlService.login();
        showSuccess("Login Successful", "You are now authenticated with NotebookLM");
      } catch (error) {
        showError(
          "Login Failed",
          `Failed to authenticate with NotebookLM:\n\n${error}`
        );
        return;
      }
    }

    // Step 5: Fetch notebook list
    showProgress("Loading notebooks...");

    let notebooks;
    try {
      notebooks = await notebookmlService.listNotebooks();
    } catch (error) {
      showError(
        "Failed to Load Notebooks",
        `Could not retrieve your notebooks:\n\n${error}`
      );
      return;
    }

    // Step 6: Show notebook selection dialog
    const selectedNotebookId = await showNotebookSelection(notebooks);

    if (!selectedNotebookId) {
      // User cancelled
      return;
    }

    // Step 7: Add URLs to selected notebook
    const progress = new BatchProgressIndicator(
      validUrls.length,
      "Adding items to NotebookLM"
    );

    let successCount = 0;
    let failCount = 0;

    for (let i = 0; i < validUrls.length; i++) {
      const { url, title } = validUrls[i];

      try {
        await notebookmlService.addUrl(selectedNotebookId, url, title);
        successCount++;
        progress.update(i + 1, title);
      } catch (error) {
        console.error(`Failed to add URL ${url}:`, error);
        failCount++;
        progress.update(i + 1, `Failed: ${title}`);
      }
    }

    // Step 8: Show completion status
    progress.complete();

    if (failCount === 0) {
      showSuccess(
        "Export Complete",
        `Successfully added ${successCount} item(s) to NotebookLM`
      );
    } else {
      showError(
        "Export Partially Complete",
        `Added ${successCount} item(s) successfully.\n${failCount} item(s) failed.`
      );
    }
  } catch (error) {
    console.error("Error in handleExportToNotebookLM:", error);
    showError(
      "Export Error",
      `An unexpected error occurred:\n\n${error}`
    );
  }
}

/**
 * Test if context menu should be enabled for selection
 */
export function shouldEnableMenu(items: any[]): boolean {
  if (!items || items.length === 0) {
    return false;
  }

  // Check if at least one item has a URL
  return items.some((item) => {
    try {
      const url = item.getField("url");
      return url && url.trim() && validateUrl(url.trim());
    } catch {
      return false;
    }
  });
}
