/**
 * Type definitions for NotebookLM API interfaces
 */

/**
 * NotebookLM notebook information
 */
export interface Notebook {
  id: string;
  title: string;
  created_at?: string;
}

/**
 * Request to add a URL to a notebook
 */
export interface AddUrlRequest {
  url: string;
  title?: string;
}

/**
 * Response from adding a URL to a notebook
 */
export interface AddUrlResponse {
  source_id: string;
  status: string;
  title?: string;
}

/**
 * Authentication status information
 */
export interface AuthStatus {
  authenticated: boolean;
  credentials_path: string;
  credentials_exist: boolean;
}

/**
 * Health check response
 */
export interface HealthStatus {
  status: string;
  authenticated: boolean;
  notebooklm_connection: boolean;
}

/**
 * Server configuration
 */
export interface ServerConfig {
  host: string;
  port: number;
  baseUrl: string;
}

/**
 * Error response from API
 */
export interface ApiError {
  detail: string;
  status_code?: number;
}
