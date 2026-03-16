# Development Guide

This guide covers development workflows for the Zotero NotebookLM Plugin.

## Development Setup

### 1. Prerequisites

- **Node.js 18+** (use `nvm use` if you have nvm installed)
- **Python 3.10+**
- **Zotero 8+** for testing
- **Git** for version control

### 2. Clone and Install

```bash
# Clone repository
git clone <your-repo-url>
cd zotero-notebooklm-plugin

# Install Node.js dependencies
npm install

# Install Python dependencies
cd python
uv sync
uv run playwright install chromium
cd ..
```

### 3. Development Workflow

#### Python Backend Development

The Python backend runs independently and can be tested without Zotero:

```bash
# Start development server with auto-reload
cd python
uvicorn server:app --reload --port 5847

# In another terminal, test endpoints
curl http://localhost:5847/api/health

# Or use the Python REPL
python
>>> from server import app
>>> from fastapi.testclient import TestClient
>>> client = TestClient(app)
>>> client.get("/api/health").json()
```

#### TypeScript Plugin Development

```bash
# Watch mode - recompiles on file changes
npm run dev

# Manual build
npm run build
```

After building, you need to reload the plugin in Zotero:
1. Open Zotero
2. Tools → Developer → Restart
3. Or close and reopen Zotero

#### Hot Reload Setup (Advanced)

For faster iteration, you can:

1. Link the build output directly to Zotero's extension directory:

```bash
# Find your Zotero profile directory
# On macOS: ~/Library/Application Support/Zotero/Profiles/xxxxxxxx.default

# Create symlink
ln -s /path/to/zotero-notebooklm-plugin/build/addon \
      ~/Library/Application\ Support/Zotero/Profiles/xxxxxxxx.default/extensions/notebooklm-exporter@example.com
```

2. Run TypeScript in watch mode: `npm run dev`
3. Restart Zotero when changes are made

## Project Architecture

### Directory Structure

```
├── src/                   # TypeScript source
│   ├── index.ts           # Plugin entry point
│   ├── hooks.ts           # Lifecycle hooks
│   ├── modules/           # Core modules
│   │   ├── contextMenu.ts      # Menu integration
│   │   ├── notebookmlService.ts # HTTP client
│   │   └── dialogs.ts          # UI components
│   └── types/             # TypeScript types
├── python/                # Python backend
│   ├── server.py          # FastAPI app
│   ├── notebooklm_handler.py  # NotebookLM API
│   └── auth_manager.py    # Authentication
├── addon/                 # Zotero plugin files
│   ├── manifest.json      # Plugin metadata
│   ├── bootstrap.js       # Bootstrap loader
│   └── locale/            # Translations
└── scripts/               # Build tooling
```

### Communication Flow

```
Zotero UI
    ↓ (user action)
Context Menu (contextMenu.ts)
    ↓ (extract URLs)
NotebookML Service (notebookmlService.ts)
    ↓ (HTTP request)
Python FastAPI Server (server.py)
    ↓ (API call)
NotebookLM Handler (notebooklm_handler.py)
    ↓ (via notebooklm-py)
NotebookLM API
```

## Testing

### Python Backend Tests

```bash
cd python

# Run with pytest
uv run pytest

# Manual API testing
curl -X GET http://localhost:5847/api/health
curl -X GET http://localhost:5847/api/notebooks
```

### Integration Testing

1. Start the Python server
2. Install plugin in Zotero
3. Create test items with URLs
4. Test the full workflow:
   - Right-click → "Add to NotebookLM"
   - Select notebook
   - Verify URLs appear in NotebookLM

### Debugging

#### TypeScript Debugging

Add console.log statements - they'll appear in:
- **Zotero 7+**: Tools → Developer → Error Console
- Or check the terminal if you started Zotero from command line

#### Python Debugging

Use the built-in logging or debugger:

```python
# In any Python file
import logging
logging.basicConfig(level=logging.DEBUG)
logger = logging.getLogger(__name__)
logger.debug("Debug message")

# Or use pdb
import pdb; pdb.set_trace()
```

Logs will appear in the terminal where you started `uvicorn`.

#### Network Debugging

Monitor HTTP requests between plugin and server:

```bash
# Watch server logs
cd python
uvicorn server:app --reload --port 5847 --log-level debug
```

## Common Development Tasks

### Adding a New API Endpoint

1. **Define endpoint in Python** (`python/server.py`):
```python
@app.get("/api/new-endpoint")
async def new_endpoint():
    return {"data": "value"}
```

2. **Add TypeScript interface** (`src/types/notebooklm.ts`):
```typescript
export interface NewEndpointResponse {
  data: string;
}
```

3. **Add service method** (`src/modules/notebookmlService.ts`):
```typescript
async newEndpoint(): Promise<NewEndpointResponse> {
  return this.request<NewEndpointResponse>("/api/new-endpoint");
}
```

4. **Use in plugin code**:
```typescript
const result = await notebookmlService.newEndpoint();
```

### Adding a New Menu Item

Edit `src/modules/contextMenu.ts`:

```typescript
export function registerContextMenu(): void {
  Zotero.MenuManager.registerMenu({
    id: "new-menu-item",
    label: "New Action",
    commandListener: handleNewAction,
    targetElement: "item-pane-item-menu",
  });
}
```

### Adding Localization

1. Edit `addon/locale/en-US/addon.ftl`
2. Add your string:
```
new-message = This is a new message
```

3. Use in code (if using Zotero's localization API)

## Building and Packaging

### Development Build

```bash
npm run build
```

Creates `build/addon/` with the compiled plugin.

### Production Package

```bash
npm run package
```

Creates `dist/zotero-notebooklm-plugin-X.Y.Z.xpi` ready for distribution.

### Version Bumping

1. Update version in `package.json`
2. Update version in `addon/manifest.json`
3. Update version in `src/index.ts`
4. Rebuild and repackage

## Code Style

### TypeScript

- Use TypeScript strict mode
- Prefer `async/await` over callbacks
- Use meaningful variable names
- Add JSDoc comments for public APIs

### Python

- Follow PEP 8 style guide
- Use type hints
- Add docstrings for functions
- Keep functions focused and small

## Dependencies

### Adding Node.js Dependencies

```bash
npm install --save-dev <package-name>
```

Update `tsconfig.json` or build scripts if needed.

### Adding Python Dependencies

```bash
cd python
uv add <package-name>
```

## Troubleshooting Development Issues

### "Module not found" in TypeScript

- Check `tsconfig.json` paths
- Ensure `npm install` was run
- Rebuild: `npm run build`

### Python server won't start

- Check port 5847 isn't in use: `lsof -i :5847`
- Verify dependencies: `uv pip list`
- Check Python version: `python --version`

### Plugin not loading in Zotero

- Check Zotero version (must be 7+)
- View error console: Tools → Developer → Error Console
- Verify `manifest.json` is valid JSON
- Try reinstalling the plugin

### Changes not appearing

- Rebuild: `npm run build`
- Restart Zotero: Tools → Developer → Restart
- Clear Zotero cache if needed

## Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/my-feature`
3. Make your changes
4. Test thoroughly
5. Commit: `git commit -m "Add my feature"`
6. Push: `git push origin feature/my-feature`
7. Create a Pull Request

## Resources

- [Zotero Plugin Development](https://www.zotero.org/support/dev/zotero_7_for_developers)
- [FastAPI Documentation](https://fastapi.tiangolo.com/)
- [notebooklm-py GitHub](https://github.com/ramonvc/notebooklm-py)
- [TypeScript Handbook](https://www.typescriptlang.org/docs/)
