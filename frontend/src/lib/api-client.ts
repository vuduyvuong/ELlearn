import axios, { AxiosError, type RawAxiosRequestHeaders } from "axios";
import type { ApiEnvelope } from "@/types";

export function normalizeBackendApiUrl(raw?: string): string {
  const trimmed = (raw || "").trim().replace(/\/+$/, "");
  if (!trimmed) return "";
  const withProtocol = /^https?:\/\//i.test(trimmed)
    ? trimmed
    : trimmed.startsWith("localhost") || trimmed.startsWith("127.0.0.1")
      ? `http://${trimmed}`
      : `https://${trimmed}`;
  return /\/api$/i.test(withProtocol) ? withProtocol : `${withProtocol}/api`;
}

const SERVER_API_BASE_URL =
  normalizeBackendApiUrl(process.env.INTERNAL_API_URL) ||
  normalizeBackendApiUrl(process.env.NEXT_PUBLIC_API_URL) ||
  "http://127.0.0.1:3001/api";
const DIRECT_API_BASE_URL = normalizeBackendApiUrl(
  process.env.NEXT_PUBLIC_DIRECT_API_URL,
);

export function isDirectBypassPath(path: string): boolean {
  let normalizedPath = path.startsWith("/") ? path : `/${path}`;
  if (normalizedPath.startsWith("/api/")) {
    normalizedPath = normalizedPath.slice(4);
  }
  return (
    normalizedPath.startsWith("/ai/") ||
    normalizedPath === "/ai" ||
    normalizedPath.startsWith("/audio/") ||
    normalizedPath === "/audio" ||
    normalizedPath === "/ping"
  );
}

export function getApiBaseUrl(): string {
  if (typeof window !== "undefined") {
    // Route browser API calls directly to Singapore Render backend when configured,
    // avoiding extra Vietnam -> Vercel US -> Render Singapore proxy round-trips.
    return DIRECT_API_BASE_URL || "/api";
  }
  return SERVER_API_BASE_URL;
}

export function getApiBaseUrlForPath(path: string): string {
  if (
    typeof window !== "undefined" &&
    DIRECT_API_BASE_URL &&
    isDirectBypassPath(path)
  ) {
    return DIRECT_API_BASE_URL;
  }
  return getApiBaseUrl();
}

export class ApiError extends Error {
  statusCode: number;
  code: string;

  constructor(statusCode: number, message: string, code = "API_ERROR") {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.code = code;
  }
}

export const apiClient = axios.create({ timeout: 55_000 });

interface RequestOptions extends RequestInit {
  token?: string | null;
}

function normalizeHeaders(headers?: HeadersInit): Record<string, string> {
  if (!headers) return {};
  if (headers instanceof Headers) {
    const out: Record<string, string> = {};
    headers.forEach((value, key) => {
      out[key] = value;
    });
    return out;
  }
  if (Array.isArray(headers)) return Object.fromEntries(headers);
  return { ...(headers as Record<string, string>) };
}

function parseBody(body: BodyInit | null | undefined): unknown {
  if (body === undefined || body === null) return undefined;
  if (typeof body === "string") {
    try {
      return JSON.parse(body);
    } catch {
      return body;
    }
  }
  return body;
}

export async function apiRequest<T>(
  path: string,
  options: RequestOptions = {},
): Promise<ApiEnvelope<T>> {
  const { token, headers, method = "GET", body, signal } = options;
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const isFormData =
    typeof FormData !== "undefined" && body instanceof FormData;

  const requestHeaders: RawAxiosRequestHeaders = {
    ...(isFormData ? {} : { "Content-Type": "application/json" }),
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...normalizeHeaders(headers),
  };

  const baseURL = getApiBaseUrlForPath(normalizedPath);

  try {
    const res = await apiClient.request<ApiEnvelope<T>>({
      baseURL,
      url: normalizedPath,
      method,
      data: isFormData ? body : parseBody(body),
      headers: requestHeaders,
      signal: signal ?? undefined,
    });
    return res.data;
  } catch (err) {
    if (axios.isAxiosError(err)) {
      const axiosErr = err as AxiosError<{ message?: string; code?: string }>;
      const status = axiosErr.response?.status ?? 503;
      const payload = axiosErr.response?.data;
      throw new ApiError(
        status,
        payload?.message || axiosErr.message || `Request failed (${status})`,
        payload?.code ||
          (axiosErr.code === "ECONNABORTED" ? "TIMEOUT" : "HTTP_ERROR"),
      );
    }
    throw err;
  }
}

export async function apiGet<T>(path: string, token?: string | null) {
  return apiRequest<T>(path, { method: "GET", token });
}

export async function apiPost<T>(
  path: string,
  body: unknown,
  token?: string | null,
) {
  return apiRequest<T>(path, {
    method: "POST",
    body: body instanceof FormData ? body : JSON.stringify(body),
    token,
  });
}

export async function apiPatch<T>(
  path: string,
  body: unknown,
  token?: string | null,
) {
  return apiRequest<T>(path, {
    method: "PATCH",
    body: JSON.stringify(body),
    token,
  });
}

export async function apiDelete<T>(path: string, token?: string | null) {
  return apiRequest<T>(path, { method: "DELETE", token });
}
