/**
 * Zotero NotebookLM Plugin - Main Entry Point
 *
 * This plugin exports Zotero items to NotebookLM notebooks via a Python backend.
 */

import { onStartup, onShutdown, checkServerHealth } from "./hooks";
import { registerContextMenu, unregisterContextMenu } from "./modules/contextMenu";

declare const Zotero: any;

/**
 * Main plugin namespace
 */
const NotebookLMExporter = {
  /**
   * Plugin ID
   */
  id: "notebooklm-exporter@example.com",

  /**
   * Plugin version
   */
  version: "1.0.0",

  /**
   * Initialization flag
   */
  initialized: false,

  /**
   * Initialize the plugin
   */
  async init(): Promise<void> {
    if (this.initialized) {
      console.log("NotebookLM Plugin already initialized");
      return;
    }

    console.log(`NotebookLM Plugin v${this.version} initializing...`);

    // Register context menu first — this must succeed even if the server
    // is not running. Do it in a separate try so a server error can't
    // prevent the menu from being registered.
    try {
      registerContextMenu();
    } catch (error) {
      console.error("Failed to register context menu:", error);
    }

    // Start the Python backend server (non-fatal if it fails).
    try {
      await onStartup();
    } catch (error) {
      // Log but do not re-throw — a non-fatal init failure (e.g. Python server
      // not running) must not propagate out of startup() or Zotero will mark
      // the plugin as incompatible and refuse to load it.
      console.error("Failed to start NotebookLM server:", error);
    }

    this.initialized = true;
    console.log("NotebookLM Plugin initialized successfully");
  },

  /**
   * Shutdown the plugin
   */
  async shutdown(): Promise<void> {
    if (!this.initialized) {
      return;
    }

    console.log("NotebookLM Plugin shutting down...");

    try {
      // Unregister context menu
      unregisterContextMenu();

      // Run shutdown hooks
      await onShutdown();

      this.initialized = false;
      console.log("NotebookLM Plugin shutdown complete");
    } catch (error) {
      console.error("Error during shutdown:", error);
    }
  },

  /**
   * Check plugin health status
   */
  async healthCheck(): Promise<{
    initialized: boolean;
    serverRunning: boolean;
  }> {
    const serverRunning = await checkServerHealth();

    return {
      initialized: this.initialized,
      serverRunning,
    };
  },
};

// Export to Zotero namespace
if (typeof Zotero !== "undefined") {
  Zotero.NotebookLMExporter = NotebookLMExporter;
}

// Export for module systems
export default NotebookLMExporter;
