// ============================================================
// API Client — Centralized fetch wrapper for backend communication
// ============================================================

export function getApiBaseUrl(): string {
  const configured = process.env.NEXT_PUBLIC_API_URL?.trim();
  if (configured) return configured.replace(/\/$/, "");

  return "https://api.dharfar.com/api/v1";
}

function getLoginRedirectPath(): string {
  if (typeof window !== "undefined") {
    const pathname = window.location.pathname;
    if (pathname.startsWith("/admin")) return "/admin";
    if (
      pathname.startsWith("/restaurant") ||
      pathname.startsWith("/dashboard") ||
      pathname.startsWith("/kitchen")
    ) {
      return "/restaurant";
    }
  }
  return "/login";
}

function isAuthEndpoint(path: string): boolean {
  return (
    path.startsWith("/auth/login") ||
    path.startsWith("/auth/customer-login") ||
    path.startsWith("/auth/verify-otp") ||
    path.startsWith("/auth/send-otp") ||
    path.startsWith("/auth/outlet-onboard") ||
    path.startsWith("/auth/refresh")
  );
}

let refreshInFlight: Promise<boolean> | null = null;

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public data?: unknown
  ) {
    super(message);
    this.name = "ApiError";
  }
}

interface RequestOptions extends Omit<RequestInit, "body"> {
  body?: unknown;
  params?: Record<string, string | number | boolean | undefined>;
  responseType?: "json" | "blob" | "text";
}

function buildUrl(path: string, params?: Record<string, string | number | boolean | undefined>): string {
  const normalizedPath = path.startsWith("/") ? path : `/${path}`;
  const url = new URL(`${getApiBaseUrl()}${normalizedPath}`);
  if (params) {
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined) url.searchParams.set(key, String(value));
    });
  }
  return url.toString();
}

function getAuthHeaders(): Record<string, string> {
  if (typeof window === "undefined") return {};
  const token = localStorage.getItem("access_token");
  return token ? { Authorization: `Bearer ${token}` } : {};
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { body, params, headers: customHeaders, responseType = "json", ...rest } = options;

  const url = buildUrl(path, params);
  const isFormData = body instanceof FormData;
  const headers: Record<string, string> = {
    "ngrok-skip-browser-warning": "true",
    ...getAuthHeaders(),
    ...(customHeaders as Record<string, string>),
  };

  if (!isFormData) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(url, {
    ...rest,
    headers,
    body: isFormData ? (body as FormData) : (body ? JSON.stringify(body) : undefined),
  });

  if (res.status === 401) {
    const errData = await res.clone().json().catch(() => null);
    const errMessage = String(errData?.message || "");
    const isNonSessionPermission401 =
      /not linked to a restaurant|access to this outlet|restaurant access required/i.test(errMessage);

    if (isAuthEndpoint(path) || isNonSessionPermission401) {
      throw new ApiError(401, errMessage || res.statusText || "Unauthorized", errData);
    }

    // Try token refresh (coalesced across concurrent 401 responses)
    const refreshed = await tryRefreshToken();
    if (refreshed) {
      const nextToken = localStorage.getItem("access_token");
      if (nextToken) {
        headers.Authorization = `Bearer ${nextToken}`;
      }
      const retryRes = await fetch(url, {
        ...rest,
        headers,
        body: isFormData ? (body as FormData) : (body ? JSON.stringify(body) : undefined),
      });
      if (!retryRes.ok) {
        const retryErrData = await retryRes.json().catch(() => null);
        throw new ApiError(retryRes.status, retryErrData?.message || retryRes.statusText, retryErrData);
      }
      
      if (responseType === "blob") return retryRes.blob() as Promise<T>;
      if (responseType === "text") return retryRes.text() as Promise<T>;
      return retryRes.json();
    }
    // Redirect to login only when not already on a login route
    if (typeof window !== "undefined") {
      localStorage.removeItem("access_token");
      localStorage.removeItem("refresh_token");
      const currentPath = window.location.pathname;
      if (
        currentPath !== "/login" &&
        currentPath !== "/admin" &&
        currentPath !== "/admin/login" &&
        currentPath !== "/restaurant"
      ) {
        window.location.href = getLoginRedirectPath();
      }
    }
    throw new ApiError(401, "Session expired");
  }

  if (!res.ok) {
    const errData = await res.json().catch(() => null);
    throw new ApiError(res.status, errData?.message || res.statusText, errData);
  }

  if (res.status === 204) return undefined as T;
  
  if (responseType === "blob") return res.blob() as Promise<T>;
  if (responseType === "text") return res.text() as Promise<T>;
  return res.json();
}

async function tryRefreshToken(): Promise<boolean> {
  if (refreshInFlight) {
    return refreshInFlight;
  }

  const refreshToken = typeof window !== "undefined" ? localStorage.getItem("refresh_token") : null;
  if (!refreshToken) return false;

  refreshInFlight = (async () => {
    try {
      const res = await fetch(`${getApiBaseUrl()}/auth/refresh`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ refreshToken }),
      });
      if (!res.ok) return false;
      const data = await res.json();
      localStorage.setItem("access_token", data.data.accessToken);
      localStorage.setItem("refresh_token", data.data.refreshToken);
      return true;
    } catch {
      return false;
    }
  })();

  try {
    return await refreshInFlight;
  } finally {
    refreshInFlight = null;
  }
}

export const api = {
  get: <T>(path: string, options?: RequestOptions) => request<T>(path, { ...options, method: "GET" }),
  post: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>(path, { ...options, method: "POST", body }),
  put: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>(path, { ...options, method: "PUT", body }),
  patch: <T>(path: string, body?: unknown, options?: RequestOptions) => request<T>(path, { ...options, method: "PATCH", body }),
  delete: <T>(path: string, options?: RequestOptions) => request<T>(path, { ...options, method: "DELETE" }),
};
