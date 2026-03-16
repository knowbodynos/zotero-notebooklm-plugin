/**
 * Plugin lifecycle hooks - startup and shutdown
 */

import { notebookmlService } from "./modules/notebookmlService";
import { showServerStarting, showServerError } from "./modules/dialogs";

declare const Zotero: any;
declare const PathUtils: any; // Zotero 8 / Firefox 140: replaces OS.Path

/**
 * Configuration for the Python server
 */
const SERVER_CONFIG = {
  host: "127.0.0.1",
  port: 5847,
  maxStartupTime: 30000, // 30 seconds
  healthCheckInterval: 500, // 500ms
};

let serverProcess: any = null;

/**
 * Startup hook - called when plugin is loaded
 */
export async function onStartup(): Promise<void> {
  console.log("NotebookLM Plugin: Starting up");

  try {
    // Check if server is already running
    const isRunning = await notebookmlService.isServerRunning();

    if (!isRunning) {
      console.log("NotebookLM server not running, attempting to start...");
      // Defer the progress window until the UI is fully ready.
      Zotero.uiReadyPromise
        ? Zotero.uiReadyPromise.then(() => showServerStarting())
        : showServerStarting();

      await startPythonServer();
    } else {
      console.log("NotebookLM server already running");
    }
  } catch (error) {
    console.error("Failed to start NotebookLM server:", error);
    // Defer any UI dialogs until the window is ready.
    const showErr = () =>
      showServerError(
        `Failed to start server: ${error}\n\nYou can start it manually with:\ncd python && uv run uvicorn server:app --port 5847`
      );
    Zotero.uiReadyPromise ? Zotero.uiReadyPromise.then(showErr) : showErr();
  }
}

/**
 * Shutdown hook - called when plugin is unloaded
 */
export async function onShutdown(): Promise<void> {
  console.log("NotebookLM Plugin: Shutting down");

  try {
    // Send shutdown signal to server
    await notebookmlService.shutdown();

    // If we started the server process, kill it
    if (serverProcess) {
      try {
        serverProcess.kill();
        serverProcess = null;
      } catch (error) {
        console.error("Error killing server process:", error);
      }
    }
  } catch (error) {
    console.error("Error during shutdown:", error);
  }
}

/**
 * Start the Python server as a background process
 */
async function startPythonServer(): Promise<void> {
  try {
    // Get the plugin directory
    const pluginDir = getPluginDirectory();
    const pythonDir = PathUtils.join(pluginDir, "python");

    // Check if Python is available
    const pythonCmd = await findPythonCommand();
    if (!pythonCmd) {
      throw new Error("Python not found. Please install Python 3.10 or higher.");
    }

    // Check if uvicorn is installed
    const uvicornInstalled = await checkUvicornInstalled(pythonCmd, pythonDir);
    if (!uvicornInstalled) {
      throw new Error(
        "Python dependencies not installed. Please run:\ncd python && uv sync"
      );
    }

    // Start the server process
    console.log("Starting Python server...");

    const args = ["-m", "uvicorn", "server:app", "--host", SERVER_CONFIG.host, "--port", String(SERVER_CONFIG.port)];

    serverProcess = await Zotero.Utilities.Internal.exec(pythonCmd, args, {
      cwd: pythonDir,
      background: true,
    });

    // Wait for server to be ready
    const serverReady = await waitForServer();

    if (!serverReady) {
      throw new Error("Server failed to start within timeout period");
    }

    console.log("Python server started successfully");
  } catch (error) {
    console.error("Failed to start Python server:", error);
    throw error;
  }
}

/**
 * Wait for server to be ready by polling health endpoint
 */
async function waitForServer(): Promise<boolean> {
  const startTime = Date.now();

  while (Date.now() - startTime < SERVER_CONFIG.maxStartupTime) {
    try {
      const isRunning = await notebookmlService.isServerRunning();
      if (isRunning) {
        return true;
      }
    } catch {
      // Server not ready yet
    }

    // Wait before next check
    await sleep(SERVER_CONFIG.healthCheckInterval);
  }

  return false;
}

/**
 * Find Python command (python3 or python)
 */
async function findPythonCommand(): Promise<string | null> {
  const commands = ["python3", "python"];

  for (const cmd of commands) {
    try {
      const result = await Zotero.Utilities.Internal.exec(cmd, ["--version"]);
      if (result && result.includes("Python 3")) {
        return cmd;
      }
    } catch {
      // Command not found, try next
    }
  }

  return null;
}

/**
 * Check if uvicorn is installed
 */
async function checkUvicornInstalled(
  pythonCmd: string,
  pythonDir: string
): Promise<boolean> {
  try {
    const result = await Zotero.Utilities.Internal.exec(
      pythonCmd,
      ["-m", "uvicorn", "--version"],
      { cwd: pythonDir }
    );
    return result !== null;
  } catch {
    return false;
  }
}

/**
 * Get the plugin installation directory
 */
function getPluginDirectory(): string {
  // In Zotero 7, we can get the plugin directory from the addon
  const addon = Zotero.Addons.getAddonByID("notebooklm-exporter@example.com");
  if (addon && addon.rootURI) {
    return addon.rootURI.replace("file://", "");
  }

  // Fallback: try to determine from Zotero profile
  const profileDir = Zotero.Profile.dir;
  return PathUtils.join(profileDir, "extensions", "notebooklm-exporter@example.com");
}

/**
 * Sleep utility
 */
function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Check server health and reconnect if needed
 */
export async function checkServerHealth(): Promise<boolean> {
  try {
    return await notebookmlService.isServerRunning();
  } catch {
    return false;
  }
}
