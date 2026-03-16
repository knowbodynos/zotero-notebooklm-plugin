# NotebookLM Exporter Plugin - English (US) Localization

# Menu items
notebooklm-export-menu-label = Add to NotebookLM
notebooklm-export-menu-tooltip = Export selected items to a NotebookLM notebook

# Dialog titles
notebooklm-select-notebook-title = Select NotebookLM Notebook
notebooklm-login-title = NotebookLM Login Required
notebooklm-error-title = Error
notebooklm-success-title = Success

# Messages
notebooklm-no-items-selected = No items selected. Please select one or more items to export.
notebooklm-no-urls-found = None of the selected items have URLs. Please add URLs to the items first.
notebooklm-invalid-urls = None of the URLs are valid. Please check the URL fields in your items.
notebooklm-select-notebook-prompt = Choose a notebook to add the selected items to:
notebooklm-login-prompt = You need to login to NotebookLM first. This will open a browser window.\n\nContinue?
notebooklm-export-complete = Successfully added { $count } item(s) to NotebookLM
notebooklm-export-partial = Added { $success } item(s) successfully.\n{ $failed } item(s) failed.
notebooklm-connecting = Connecting to NotebookLM server...
notebooklm-loading-notebooks = Loading notebooks...
notebooklm-adding-items = Adding items to NotebookLM
notebooklm-server-starting = Starting NotebookLM server...

# Errors
notebooklm-server-not-running = The NotebookLM server is not running. Please start it with:\n\ncd python && uvicorn server:app --port 5847
notebooklm-login-failed = Failed to authenticate with NotebookLM:\n\n{ $error }
notebooklm-load-notebooks-failed = Could not retrieve your notebooks:\n\n{ $error }
notebooklm-export-error = An unexpected error occurred:\n\n{ $error }
notebooklm-no-notebooks = You don't have any NotebookLM notebooks yet. Please create one at notebooklm.google.com first.

# Server messages
notebooklm-server-error = Failed to connect to NotebookLM server:\n\n{ $error }\n\nPlease check the Python server is running.
