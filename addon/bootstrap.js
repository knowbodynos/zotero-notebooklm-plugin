/**
 * Bootstrap loader for Zotero 8 plugin.
 *
 * Rules that must hold here:
 *  - No top-level code that can throw (keep install-time evaluation clean).
 *  - Services is a global in Zotero's bootstrap sandbox — no import needed.
 *  - Always await Zotero.initializationPromise before touching any Zotero API.
 *  - startup() must never throw; Zotero treats an unhandled rejection as
 *    incompatibility and refuses to load the add-on.
 */

"use strict";

function install(data, reason) {}
function uninstall(data, reason) {}

async function startup({ id, version, resourceURI, rootURI }, reason) {
  try {
    // Wait for the Zotero data layer to be ready.
    await Zotero.initializationPromise;

    // Load the bundled plugin into the current scope.
    Services.scriptloader.loadSubScript(rootURI + "content/index.js");

    // Wait for the main window (and its XUL elements like #zotero-itemmenu)
    // to be fully loaded. Without this, getMainWindow() returns null and
    // DOM injection silently fails.
    if (Zotero.uiReadyPromise) {
      await Zotero.uiReadyPromise;
    }

    if (Zotero.NotebookLMExporter) {
      await Zotero.NotebookLMExporter.init();
    }
  } catch (e) {
    Zotero.logError(e);
  }
}

function shutdown({ id, version, resourceURI, rootURI }, reason) {
  try {
    if (Zotero.NotebookLMExporter) {
      Zotero.NotebookLMExporter.shutdown();
    }
  } catch (e) {
    Zotero.logError(e);
  }
}
