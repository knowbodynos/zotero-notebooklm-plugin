"""Authentication management for NotebookLM."""
import os
import stat
import subprocess
import sys
from pathlib import Path


class AuthManager:
    """Manages NotebookLM authentication state."""

    def __init__(self):
        """Initialize authentication manager."""
        # notebooklm-py saves Playwright storage state here after `notebooklm login`
        self.storage_state_path = Path.home() / ".notebooklm" / "storage_state.json"
        self._secure_credentials()

    def _secure_credentials(self) -> None:
        """Tighten permissions on the credentials directory and file (owner-only)."""
        cred_dir = self.storage_state_path.parent
        try:
            if cred_dir.exists():
                os.chmod(cred_dir, stat.S_IRWXU)  # 700: rwx------
            if self.storage_state_path.exists():
                os.chmod(self.storage_state_path, stat.S_IRUSR | stat.S_IWUSR)  # 600: rw-------
        except OSError as e:
            print(f"Warning: could not tighten credentials permissions: {e}")

    def is_authenticated(self) -> bool:
        """
        Check if user is authenticated with NotebookLM.

        Returns:
            bool: True if the Playwright storage state file exists (written by `notebooklm login`)
        """
        return self.storage_state_path.exists()

    def login_interactive(self) -> bool:
        """
        Trigger interactive browser-based login flow.

        This will open a browser window for the user to authenticate.

        Returns:
            bool: True if login was successful
        """
        try:
            # Use the same Python interpreter that's running the server so the
            # notebooklm CLI is guaranteed to be available (inside the uv venv).
            result = subprocess.run(
                [sys.executable, "-m", "notebooklm", "login"],
                timeout=300,  # 5 minute timeout for user to complete auth
            )
            if result.returncode == 0:
                self._secure_credentials()
                return True
            return False
        except subprocess.TimeoutExpired:
            print("Login timed out after 5 minutes")
            return False
        except Exception as e:
            print(f"Login failed: {e}")
            return False

    def get_credentials_status(self) -> dict:
        """
        Get detailed authentication status.

        Returns:
            dict: Status information including authenticated state
        """
        is_auth = self.is_authenticated()
        return {
            "authenticated": is_auth,
            "credentials_path": str(self.storage_state_path),
            "credentials_exist": is_auth,
        }
