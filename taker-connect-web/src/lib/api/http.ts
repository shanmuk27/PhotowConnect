/**
 * PHP API transport layer.
 *
 * The PHP backend responds with `{ success, message, data }` and uses
 * bearer tokens for authentication. This module never logs token values.
 */

import { ApiError, NetworkError, TimeoutError } from "./errors";

export interface ApiEnvelope<T = unknown> {
  success: boolean;
  message: string;
  data: T | null;
}

export interface RequestOptions {
  method?: "GET" | "POST" | "PUT" | "PATCH" | "DELETE";
  /** Serialized to JSON and sent as the request body. */
  body?: unknown;
  /** Raw headers. Auth is injected separately to keep it out of logs. */
  headers?: Record<string, string>;
  /** AbortSignal for cancellation. */
  signal?: AbortSignal;
  /** Timeout in ms. Defaults to 15s, 30s for uploads. */
  timeoutMs?: number;
  /** Do not treat 4xx/5xx as thrown errors; return the envelope instead. */
  allowErrorResponse?: boolean;
  cache?: RequestCache;
  revalidate?: number;
}

export const DEFAULT_TIMEOUT = 15_000;
export const UPLOAD_TIMEOUT = 60_000;

export function joinUrl(base: string, path: string): string {
  return `${base.replace(/\/+$/, "")}/${path.replace(/^\/+/, "")}`;
}

export async function request<T = unknown>(
  baseUrl: string,
  path: string,
  options: RequestOptions = {},
): Promise<ApiEnvelope<T>> {
  const {
    method = "GET",
    body,
    headers = {},
    signal,
    timeoutMs = method === "GET" ? DEFAULT_TIMEOUT : DEFAULT_TIMEOUT,
    allowErrorResponse = false,
    cache,
  } = options;

  const url = joinUrl(baseUrl, path);
  const controller = new AbortController();
  const externalSignal = signal;

  const onAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) controller.abort();
    else externalSignal.addEventListener("abort", onAbort, { once: true });
  }

  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const response = await fetch(url, {
      method,
      headers: {
        Accept: "application/json",
        ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal: controller.signal,
      cache,
      ...(cache === undefined && method === "GET" ? {} : {}),
    });

    if (response.status === 408 || response.status === 504) {
      throw new TimeoutError();
    }

    const text = await response.text();
    let parsed: ApiEnvelope<T> | undefined;
    try {
      parsed = text ? (JSON.parse(text) as ApiEnvelope<T>) : undefined;
    } catch {
      parsed = undefined;
    }

    if (!response.ok) {
      const message = parsed?.message ?? `Request failed with status ${response.status}`;
      const error = new ApiError(response.status, message, parsed?.data ?? null);
      if (allowErrorResponse) {
        return { success: false, message, data: (parsed?.data ?? null) as T | null };
      }
      throw error;
    }

    return parsed ?? { success: true, message: "", data: null };
  } catch (error) {
    if (externalSignal?.aborted) {
      throw Object.assign(new Error("Request aborted"), { name: "AbortError" });
    }
    if (error instanceof ApiError || error instanceof TimeoutError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new TimeoutError();
    }
    throw new NetworkError("Unable to reach the server. Check your connection.", error);
  } finally {
    clearTimeout(timeout);
    if (externalSignal) externalSignal.removeEventListener("abort", onAbort);
  }
}
