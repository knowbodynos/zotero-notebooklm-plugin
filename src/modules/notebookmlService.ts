/**
 * NotebookLM Service - HTTP client for Python backend communication
 */

import type {
  Notebook,
  AddUrlRequest,
  AddUrlResponse,
  AuthStatus,
  HealthStatus,
  ServerConfig,
} from "../types/notebooklm";

/**
 * Service for communicating with the Python NotebookLM backend server
 */
export class NotebookMLService {
  private config: ServerConfig;

  constructor(config?: Partial<ServerConfig>) {
    this.config = {
      host: config?.host || "127.0.0.1",
      port: config?.port || 5847,
      baseUrl: config?.baseUrl || "http://127.0.0.1:5847",
    };
  }

  /**
   * Make HTTP request to backend server
   */
  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.config.baseUrl}${endpoint}`;

    try {
      const response = await fetch(url, {
        ...options,
        headers: {
          "Content-Type": "application/json",
          ...options.headers,
        },
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({
          detail: response.statusText,
        })) as { detail?: string };
        throw new Error(errorData.detail || `HTTP ${response.status}`);
      }

      return await response.json() as T;
    } catch (error) {
      if (error instanceof TypeError && error.message.includes("fetch")) {
        throw new Error(
          "Cannot connect to NotebookLM server. Is it running?"
        );
      }
      throw error;
    }
  }

  /**
   * Check if server is healthy and reachable
   */
  async healthCheck(): Promise<HealthStatus> {
    return this.request<HealthStatus>("/api/health");
  }

  /**
   * Check authentication status
   */
  async getAuthStatus(): Promise<AuthStatus> {
    return this.request<AuthStatus>("/api/auth/status");
  }

  /**
   * Trigger interactive browser login
   */
  async login(): Promise<{ status: string; authenticated: boolean }> {
    return this.request("/api/auth/login", {
      method: "POST",
    });
  }

  /**
   * Get list of all notebooks
   */
  async listNotebooks(): Promise<Notebook[]> {
    return this.request<Notebook[]>("/api/notebooks");
  }

  /**
   * Add a URL to a specific notebook
   */
  async addUrl(
    notebookId: string,
    url: string,
    title?: string
  ): Promise<AddUrlResponse> {
    const requestData: AddUrlRequest = {
      url,
      title,
    };

    return this.request<AddUrlResponse>(
      `/api/notebooks/${notebookId}/urls`,
      {
        method: "POST",
        body: JSON.stringify(requestData),
      }
    );
  }

  /**
   * Add multiple URLs to a notebook
   */
  async addUrls(
    notebookId: string,
    urls: Array<{ url: string; title?: string }>
  ): Promise<AddUrlResponse[]> {
    const results: AddUrlResponse[] = [];

    for (const { url, title } of urls) {
      try {
        const result = await this.addUrl(notebookId, url, title);
        results.push(result);
      } catch (error) {
        console.error(`Failed to add URL ${url}:`, error);
        // Continue with other URLs even if one fails
        results.push({
          source_id: "",
          status: "error",
          title: title || url,
        });
      }
    }

    return results;
  }

  /**
   * Send shutdown signal to server
   */
  async shutdown(): Promise<void> {
    try {
      await this.request("/api/shutdown", { method: "POST" });
    } catch (error) {
      // Ignore errors on shutdown
      console.log("Shutdown signal sent");
    }
  }

  /**
   * Test if server is running
   */
  async isServerRunning(): Promise<boolean> {
    try {
      await this.healthCheck();
      return true;
    } catch {
      return false;
    }
  }
}

// Export singleton instance
export const notebookmlService = new NotebookMLService();
