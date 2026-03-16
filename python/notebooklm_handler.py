"""NotebookLM API handler using notebooklm-py library."""
from typing import List, Dict, Optional
from notebooklm import NotebookLMClient
from notebooklm.exceptions import NotebookNotFoundError, AuthError


class NotebookLMHandler:
    """Handles NotebookLM API operations."""

    def _check_authenticated(self):
        """Raise AuthError if storage state file is missing."""
        from pathlib import Path
        storage = Path.home() / ".notebooklm" / "storage_state.json"
        if not storage.exists():
            raise AuthError("Not authenticated. Run: uv run notebooklm login")

    async def list_notebooks(self) -> List[Dict[str, str]]:
        """
        List all available NotebookLM notebooks.

        Returns:
            List[Dict]: List of notebooks with id and title.

        Raises:
            AuthError: If not authenticated
        """
        self._check_authenticated()
        async with await NotebookLMClient.from_storage() as client:
            notebooks = await client.notebooks.list()
            return [
                {
                    "id": nb.id,
                    "title": nb.title,
                    "created_at": str(nb.created_at) if hasattr(nb, "created_at") else None,
                }
                for nb in notebooks
            ]

    async def add_url(self, notebook_id: str, url: str, title: Optional[str] = None) -> Dict[str, str]:
        """
        Add a URL to a NotebookLM notebook.

        Args:
            notebook_id: The ID of the notebook to add to
            url: The URL to add
            title: Ignored (notebooklm-py no longer accepts a title for URL sources)

        Returns:
            Dict: Response with source_id and status

        Raises:
            NotebookNotFoundError: If notebook doesn't exist
            AuthError: If not authenticated
        """
        self._check_authenticated()
        async with await NotebookLMClient.from_storage() as client:
            source = await client.sources.add_url(
                notebook_id=notebook_id,
                url=url,
                wait=True,
            )
            return {
                "source_id": source.id,
                "status": "success",
                "title": getattr(source, "title", url),
            }

    async def test_connection(self) -> bool:
        """
        Test if the connection to NotebookLM is working.

        Returns:
            bool: True if connection is working
        """
        try:
            self._check_authenticated()
            async with await NotebookLMClient.from_storage() as client:
                await client.notebooks.list()
            return True
        except Exception:
            return False
