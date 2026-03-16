#!/usr/bin/env node

/**
 * Package script for Zotero NotebookLM Plugin
 *
 * Creates an XPI (ZIP) file that can be installed in Zotero
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const ROOT_DIR = path.join(__dirname, '..');
const BUILD_DIR = path.join(ROOT_DIR, 'build');
const ADDON_DIR = path.join(BUILD_DIR, 'addon');
const DIST_DIR = path.join(ROOT_DIR, 'dist');

// Read version from package.json
const packageJson = JSON.parse(fs.readFileSync(path.join(ROOT_DIR, 'package.json'), 'utf8'));
const version = packageJson.version;
const XPI_NAME = `zotero-notebooklm-plugin-${version}.xpi`;

console.log('Packaging Zotero NotebookLM Plugin...\n');

// Step 1: Ensure addon is built
if (!fs.existsSync(ADDON_DIR)) {
  console.log('Build directory not found. Running build first...');
  try {
    execSync('npm run build', { cwd: ROOT_DIR, stdio: 'inherit' });
  } catch (error) {
    console.error('Build failed');
    process.exit(1);
  }
}

// Step 2: Create dist directory
console.log('Creating distribution package...');
if (!fs.existsSync(DIST_DIR)) {
  fs.mkdirSync(DIST_DIR, { recursive: true });
}

// Step 3: Create XPI (ZIP file)
const xpiPath = path.join(DIST_DIR, XPI_NAME);

// Remove old XPI if it exists
if (fs.existsSync(xpiPath)) {
  fs.unlinkSync(xpiPath);
}

// Create ZIP using native commands
try {
  if (process.platform === 'win32') {
    // Windows: use PowerShell
    execSync(
      `powershell Compress-Archive -Path "${ADDON_DIR}\\*" -DestinationPath "${xpiPath}"`,
      { cwd: ROOT_DIR }
    );
  } else {
    // Unix: use zip command
    execSync(
      `cd "${ADDON_DIR}" && zip -r "${xpiPath}" .`,
      { cwd: ROOT_DIR, stdio: 'inherit' }
    );
  }
} catch (error) {
  console.error('Failed to create XPI package');
  process.exit(1);
}

console.log('\n✓ Package created successfully!');
console.log(`Location: ${xpiPath}`);
console.log(`\nTo install in Zotero:`);
console.log(`1. Open Zotero`);
console.log(`2. Go to Tools → Plugins`);
console.log(`3. Click gear icon → Install Plugin From File`);
console.log(`4. Select: ${xpiPath}`);
