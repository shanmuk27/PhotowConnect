import { request, type RequestOptions, type ApiEnvelope, joinUrl } from "./http";
import { ApiError, getErrorMessage } from "./errors";
import { endpoints } from "./endpoints";
import type { AuthResponse } from "./types";

export interface AuthSession {
  user: unknown;
  accessToken: string;
  refreshToken: string;
}

export interface AuthGateway {
  getAccessToken: () => string | null;
  getRefreshToken: () => string | null;
  onSessionRefreshed: (session: { accessToken: string; refreshToken: string }) => void;
  onSessionExpired: () => void;
}

const TOKEN_RESTORATION_KEY = "takerconnect:session:restore";

class ApiClient {
  readonly baseUrl: string;
  private gateway: AuthGateway | null = null;
  private refreshPromise: Promise<boolean> | null = null;

  constructor(baseUrl: string) {
    this.baseUrl = baseUrl.replace(/\/+$/, "");
  }

  setAuthGateway(gateway: AuthGateway) {
    this.gateway = gateway;
  }

  /**
   * Low-level request. Injects the bearer token, transparently refreshes
   * once on 401 (single-flight), and never logs tokens.
   */
  async raw<T = unknown>(path: string, options: RequestOptions = {}): Promise<ApiEnvelope<T>> {
    const gateway = this.gateway;
    const accessToken = gateway?.getAccessToken() ?? null;

    const headers: Record<string, string> = { ...options.headers };
    if (accessToken) headers.Authorization = `Bearer ${accessToken}`;

    try {
      return await request<T>(this.baseUrl, path, { ...options, headers });
    } catch (error) {
      if (error instanceof ApiError && error.status === 401 && gateway && accessToken) {
        const refreshed = await this.refreshTokens();
        if (refreshed) {
          const newToken = gateway.getAccessToken();
          const retryHeaders = { ...options.headers };
          if (newToken) retryHeaders.Authorization = `Bearer ${newToken}`;
          return request<T>(this.baseUrl, path, { ...options, headers: retryHeaders });
        }
      }
      throw error;
    }
  }

  /** Single-flight refresh: concurrent 401s share one refresh attempt. */
  private async refreshTokens(): Promise<boolean> {
    const gateway = this.gateway;
    if (!gateway) return false;
    if (!this.refreshPromise) {
      this.refreshPromise = (async () => {
        try {
          const refreshToken = gateway.getRefreshToken();
          if (!refreshToken) {
            gateway.onSessionExpired();
            return false;
          }
          const res = await request<AuthResponse>(this.baseUrl, endpoints.auth.refreshToken, {
            method: "POST",
            body: { refreshToken },
            timeoutMs: 10_000,
          });
          const data = res.data;
          if (!data?.access_token || !data.refresh_token) {
            gateway.onSessionExpired();
            return false;
          }
          gateway.onSessionRefreshed({
            accessToken: data.access_token,
            refreshToken: data.refresh_token,
          });
          return true;
        } catch {
          gateway.onSessionExpired();
          return false;
        } finally {
          this.refreshPromise = null;
        }
      })();
    }
    return this.refreshPromise;
  }

  /**
   * Server-friendly fetch: no auth injection, no refresh. Use in Server
   * Components / Route Handlers where the token is provided explicitly.
   */
  async serverFetch<T = unknown>(
    path: string,
    token: string | null,
    options: RequestOptions = {},
  ): Promise<ApiEnvelope<T>> {
    const headers: Record<string, string> = { ...options.headers };
    if (token) headers.Authorization = `Bearer ${token}`;
    return request<T>(this.baseUrl, path, { ...options, headers });
  }

  buildUrl(path: string, query?: Record<string, string | number | boolean | null | undefined>) {
    const url = joinUrl(this.baseUrl, path);
    if (!query) return url;
    const params = new URLSearchParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== null && value !== undefined && value !== "") {
        params.set(key, String(value));
      }
    }
    const qs = params.toString();
    return qs ? `${url}?${qs}` : url;
  }

  getErrorMessage(error: unknown) {
    return getErrorMessage(error);
  }

  /** Persist a "logged in" hint for app-level redirects after reload. */
  rememberSession() {
    if (typeof window !== "undefined") {
      window.sessionStorage.setItem(TOKEN_RESTORATION_KEY, "1");
    }
  }

  forgetSession() {
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(TOKEN_RESTORATION_KEY);
    }
  }

  hasSessionHint() {
    return typeof window !== "undefined" && window.sessionStorage.getItem(TOKEN_RESTORATION_KEY) === "1";
  }
}

export const api = new ApiClient(process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost/api");
