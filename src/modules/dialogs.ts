/**
 * Dialog utilities for NotebookLM plugin
 */

import type { Notebook } from "../types/notebooklm";

declare const Zotero: any;
declare const Services: any;

/**
 * Show notebook selection dialog
 */
export async function showNotebookSelection(
  notebooks: Notebook[]
): Promise<string | null> {
  if (notebooks.length === 0) {
    showError(
      "No Notebooks Found",
      "You don't have any NotebookLM notebooks yet. Please create one at notebooklm.google.com first."
    );
    return null;
  }

  const options = notebooks.map((nb) => nb.title);
  const selected: { value?: number } = {};

  const result = Services.prompt.select(
    null,
    "Select NotebookLM Notebook",
    "Choose a notebook to add the selected items to:",
    options.length,
    options,
    selected
  );

  if (result && selected.value !== undefined) {
    return notebooks[selected.value].id;
  }

  return null;
}

/**
 * Show progress notification
 */
export function showProgress(message: string): void {
  const progressWindow = new Zotero.ProgressWindow({ closeOnClick: false });
  progressWindow.changeHeadline("NotebookLM Export");
  progressWindow.addDescription(message);
  progressWindow.show();
  progressWindow.startCloseTimer(3000);
}

/**
 * Show success notification
 */
export function showSuccess(title: string, message: string): void {
  const progressWindow = new Zotero.ProgressWindow({ closeOnClick: true });
  progressWindow.changeHeadline(title);
  progressWindow.addDescription(message);
  progressWindow.show();
  progressWindow.startCloseTimer(4000);
}

/**
 * Show error dialog
 */
export function showError(title: string, message: string): void {
  Services.prompt.alert(null, title, message);
}

/**
 * Show confirmation dialog
 */
export function showConfirmation(
  title: string,
  message: string
): boolean {
  return Services.prompt.confirm(null, title, message);
}

/**
 * Show progress indicator for batch operations
 */
export class BatchProgressIndicator {
  private progressWindow: any;
  private total: number;
  private current: number = 0;
  private description: string;

  constructor(total: number, description: string = "Processing items") {
    this.total = total;
    this.description = description;
    this.progressWindow = new Zotero.ProgressWindow({ closeOnClick: false });
    this.progressWindow.changeHeadline("NotebookLM Export");
    this.progressWindow.addDescription(`${description}: 0/${total}`);
    this.progressWindow.show();
  }

  /**
   * Update progress
   */
  update(current: number, itemName?: string): void {
    this.current = current;
    const message = itemName
      ? `${this.description}: ${current}/${this.total} - ${itemName}`
      : `${this.description}: ${current}/${this.total}`;

    this.progressWindow.addDescription(message);
  }

  /**
   * Increment progress by 1
   */
  increment(itemName?: string): void {
    this.update(this.current + 1, itemName);
  }

  /**
   * Complete and close progress window
   */
  complete(message?: string): void {
    const finalMessage = message || `Completed ${this.total} items`;
    this.progressWindow.addDescription(finalMessage);
    this.progressWindow.startCloseTimer(3000);
  }

  /**
   * Close progress window immediately
   */
  close(): void {
    this.progressWindow.close();
  }
}

/**
 * Show login prompt
 */
export function showLoginPrompt(): boolean {
  return Services.prompt.confirm(
    null,
    "NotebookLM Login Required",
    "You need to login to NotebookLM first. This will open a browser window.\n\nContinue?"
  );
}

/**
 * Show server startup notification
 */
export function showServerStarting(): void {
  const progressWindow = new Zotero.ProgressWindow({ closeOnClick: false });
  progressWindow.changeHeadline("NotebookLM Plugin");
  progressWindow.addDescription("Starting NotebookLM server...");
  progressWindow.show();
  progressWindow.startCloseTimer(3000);
}

/**
 * Show server error
 */
export function showServerError(error: string): void {
  showError(
    "NotebookLM Server Error",
    `Failed to connect to NotebookLM server:\n\n${error}\n\nPlease check the Python server is running.`
  );
}
