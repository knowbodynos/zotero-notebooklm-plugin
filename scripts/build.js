#!/usr/bin/env node

/**
 * Build script for Zotero NotebookLM Plugin
 *
 * 1. Cleans build/addon/
 * 2. Copies addon/ static files → build/addon/
 * 3. Copies python/ files      → build/addon/python/
 * 4. Bundles src/index.ts      → build/addon/content/index.js  (via esbuild)
 */

const fs = require("fs");
const path = require("path");
const esbuild = require("esbuild");

const ROOT_DIR = path.join(__dirname, "..");
const ADDON_OUT = path.join(ROOT_DIR, "build", "addon");

// ── 1. Clean output ──────────────────────────────────────────────────────────
console.log("1. Cleaning build/addon/...");
if (fs.existsSync(ADDON_OUT)) {
  fs.rmSync(ADDON_OUT, { recursive: true });
}

// ── 2. Copy static addon/ files ──────────────────────────────────────────────
console.log("2. Copying addon/ files...");
copyDir(path.join(ROOT_DIR, "addon"), ADDON_OUT);

// ── 3. Copy Python backend ───────────────────────────────────────────────────
console.log("3. Copying Python backend...");
const pythonOut = path.join(ADDON_OUT, "python");
fs.mkdirSync(pythonOut, { recursive: true });
for (const file of ["server.py", "notebooklm_handler.py", "auth_manager.py", "pyproject.toml"]) {
  const src = path.join(ROOT_DIR, "python", file);
  if (fs.existsSync(src)) {
    fs.copyFileSync(src, path.join(pythonOut, file));
  }
}

// ── 4. Bundle TypeScript → content/index.js ──────────────────────────────────
console.log("4. Bundling TypeScript...");
const contentOut = path.join(ADDON_OUT, "content");
fs.mkdirSync(contentOut, { recursive: true });

// Zotero's bootstrap scope has no `console` global. Inject a shim that
// forwards to Zotero.debug / Zotero.logError so existing console.* calls
// in the plugin code work without modification.
const consoleBanner = `
var console = {
  log:   function() { try { Zotero.debug("[NotebookLM] " + Array.prototype.join.call(arguments, " ")); } catch(e) {} },
  info:  function() { try { Zotero.debug("[NotebookLM] " + Array.prototype.join.call(arguments, " ")); } catch(e) {} },
  warn:  function() { try { Zotero.debug("[NotebookLM] WARN: " + Array.prototype.join.call(arguments, " ")); } catch(e) {} },
  error: function() { try { Zotero.logError("[NotebookLM] " + Array.prototype.join.call(arguments, " ")); } catch(e) {} },
};
`;

esbuild.buildSync({
  entryPoints: [path.join(ROOT_DIR, "src", "index.ts")],
  outfile: path.join(contentOut, "index.js"),
  bundle: true,
  format: "iife",         // loadSubScript runs in global scope; IIFE keeps module clean
  platform: "browser",
  target: "firefox115",   // Zotero 8 minimum baseline
  treeShaking: true,
  banner: { js: consoleBanner },
});

console.log("\n✓ Build complete → build/addon/");

// ── Helpers ──────────────────────────────────────────────────────────────────
function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true });
  for (const entry of fs.readdirSync(src, { withFileTypes: true })) {
    const srcPath = path.join(src, entry.name);
    const destPath = path.join(dest, entry.name);
    if (entry.isDirectory()) {
      copyDir(srcPath, destPath);
    } else {
      fs.copyFileSync(srcPath, destPath);
    }
  }
}
