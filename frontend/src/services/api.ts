import {
  enableStaticDemoFallback,
  generateDemoCsvReport,
  handleDemoApiRequest,
  shouldUseStaticDemoFallback,
} from "@/services/demoApiFallback";

const API_BASE = import.meta.env.VITE_API_BASE_URL || "/api";

export function getStoredToken(): string | null {
  return localStorage.getItem("poshanpulse_token");
}

export function setStoredToken(token: string | null) {
  if (token) {
    localStorage.setItem("poshanpulse_token", token);
  } else {
    localStorage.removeItem("poshanpulse_token");
  }
}

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  if (shouldUseStaticDemoFallback()) {
    return handleDemoApiRequest<T>(path, options);
  }

  const token = getStoredToken();
  const headers = new Headers(options.headers || {});
  if (!(options.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }

  const canAutoFallback =
    !import.meta.env.VITE_API_BASE_URL &&
    typeof window !== "undefined" &&
    (window.location.hostname.endsWith("github.io") ||
      window.location.hostname === "localhost" ||
      window.location.hostname === "127.0.0.1");

  let response: Response;
  try {
    response = await fetch(`${API_BASE}${path}`, {
      ...options,
      headers,
    });
  } catch (err) {
    // If no custom API base is configured and backend isn't running, fall back to static demo mode
    if (canAutoFallback) {
      enableStaticDemoFallback();
      return handleDemoApiRequest<T>(path, options);
    }
    throw err;
  }

  // Static hosts (404/405) or local Vite dev proxy without backend running (500/502/504)
  if (
    canAutoFallback &&
    (response.status === 405 || response.status === 404 || response.status >= 500)
  ) {
    enableStaticDemoFallback();
    return handleDemoApiRequest<T>(path, options);
  }

  if (!response.ok) {
    let detail = `Request failed (${response.status})`;
    try {
      const errData = await response.json();
      detail = errData.detail || errData.message || detail;
    } catch {
      // ignore non-json error
    }
    throw new ApiError(response.status, detail);
  }

  if (response.status === 204) {
    return {} as T;
  }
  return response.json() as Promise<T>;
}

export async function downloadFileFromApi(path: string, filename: string) {
  if (shouldUseStaticDemoFallback()) {
    const csv = generateDemoCsvReport(path);
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename.endsWith(".pdf") ? filename.replace(/\.pdf$/, ".csv") : filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.URL.revokeObjectURL(url);
    return;
  }

  const token = getStoredToken();
  const headers = new Headers();
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const response = await fetch(`${API_BASE}${path}`, { headers });
  if (!response.ok) {
    throw new ApiError(response.status, "Failed to download report.");
  }
  const blob = await response.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}
