"""FastAPI server for NotebookLM integration with Zotero plugin."""
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from typing import List, Optional
import uvicorn

from auth_manager import AuthManager
from notebooklm_handler import NotebookLMHandler
from notebooklm.exceptions import NotebookNotFoundError, AuthError


app = FastAPI(title="Zotero NotebookLM Bridge")

# Enable CORS for localhost communication
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Zotero plugin runs locally
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Initialize handlers
auth_manager = AuthManager()
notebooklm_handler = NotebookLMHandler()


# Request/Response models
class AddUrlRequest(BaseModel):
    """Request to add a URL to a notebook."""
    url: str
    title: Optional[str] = None


class AddUrlResponse(BaseModel):
    """Response from adding a URL."""
    source_id: str
    status: str
    title: Optional[str] = None


class AuthStatusResponse(BaseModel):
    """Authentication status response."""
    authenticated: bool
    credentials_path: str
    credentials_exist: bool


class NotebookInfo(BaseModel):
    """Notebook information."""
    id: str
    title: str
    created_at: Optional[str] = None


# Health check endpoint
@app.get("/")
async def root():
    """Health check endpoint."""
    return {"status": "ok", "service": "Zotero NotebookLM Bridge"}


@app.get("/api/health")
async def health_check():
    """Detailed health check."""
    return {
        "status": "healthy",
        "authenticated": auth_manager.is_authenticated(),
        "notebooklm_connection": await notebooklm_handler.test_connection()
    }


# Authentication endpoints
@app.get("/api/auth/status", response_model=AuthStatusResponse)
async def auth_status():
    """
    Check authentication status.

    Returns authentication state and credential information.
    """
    status = auth_manager.get_credentials_status()
    return status


@app.post("/api/auth/login")
async def login():
    """
    Trigger interactive browser login flow.

    Opens a browser window for user authentication.
    Returns success status.
    """
    success = auth_manager.login_interactive()

    if success:
        return {"status": "success", "authenticated": True}
    else:
        raise HTTPException(status_code=500, detail="Login failed")


# Notebook endpoints
@app.get("/api/notebooks", response_model=List[NotebookInfo])
async def list_notebooks():
    """
    List all available NotebookLM notebooks.

    Returns list of notebooks with id, title, and metadata.
    """
    try:
        notebooks = await notebooklm_handler.list_notebooks()
        return notebooks
    except AuthError:
        raise HTTPException(
            status_code=401,
            detail="Not authenticated. Please login first."
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


@app.post("/api/notebooks/{notebook_id}/urls", response_model=AddUrlResponse)
async def add_url(notebook_id: str, request: AddUrlRequest):
    """
    Add a URL to a specific notebook.

    Args:
        notebook_id: ID of the notebook to add to
        request: AddUrlRequest with URL and optional title

    Returns:
        AddUrlResponse with source_id and status
    """
    try:
        result = await notebooklm_handler.add_url(
            notebook_id=notebook_id,
            url=request.url,
            title=request.title
        )
        return result
    except NotebookNotFoundError:
        raise HTTPException(
            status_code=404,
            detail=f"Notebook {notebook_id} not found"
        )
    except AuthError:
        raise HTTPException(
            status_code=401,
            detail="Not authenticated. Please login first."
        )
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# Graceful shutdown endpoint
@app.post("/api/shutdown")
async def shutdown():
    """Graceful shutdown endpoint for cleanup."""
    return {"status": "shutting down"}


if __name__ == "__main__":
    # Run server on port 5847
    uvicorn.run(app, host="127.0.0.1", port=5847, log_level="info")
