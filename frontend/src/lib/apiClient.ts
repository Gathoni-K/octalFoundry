import { supabase } from "./supabaseClient";

function resolveApiBaseUrl(): string {
    let url = import.meta.env.VITE_API_BASE_URL?.trim().replace(/^["']|["']$/g, "") ?? "";

    // Fallback: in case VITE_API_BASE_URL was accidentally pasted/merged into VITE_SUPABASE_ANON_KEY on deployment platforms
    if (!url && import.meta.env.VITE_SUPABASE_ANON_KEY?.includes("VITE_API_BASE_URL=")) {
        const match = import.meta.env.VITE_SUPABASE_ANON_KEY.match(/VITE_API_BASE_URL=([^\s"']+)/);
        if (match) {
            url = match[1];
        }
    }

    return url.replace(/\/+$/, "");
}

const API_BASE_URL = resolveApiBaseUrl();

if (!API_BASE_URL) {
    throw new Error("Missing VITE_API_BASE_URL environment variable");
}

function buildUrl(path: string): string {
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    return `${API_BASE_URL}${cleanPath}`;
}

/**
 * Fire a lightweight ping to the backend health endpoint immediately on load.
 * Fails silently so it never blocks the UI, but prompts Render to start waking
 * up the server while the user is viewing the landing page or logging in.
 */
export function warmupBackend(): void {
    try {
        const url = buildUrl("/api/health");
        fetch(url, { method: "GET" }).catch(() => {
            // Fails silently by design
        });
    } catch {
        // Ignore initialization errors
    }
}

// Trigger warmup immediately upon module load
warmupBackend();

function cleanJwtToken(rawToken: string | undefined): string {
    if (!rawToken) return "";
    const trimmed = rawToken.trim().replace(/^["']|["']$/g, "");
    const match = trimmed.match(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/);
    return match ? match[0] : trimmed.split(/\s+/)[0];
}

export class ApiError extends Error {
    public code: string;
    public statusCode: number;

    constructor(message: string, code: string, statusCode: number) {
        super(message);
        this.name = "ApiError";
        this.code = code;
        this.statusCode = statusCode;
    }
}

async function getAuthHeader(): Promise<HeadersInit> {
    const { data, error } = await supabase.auth.getSession();

    if (error || !data.session) {
        throw new ApiError("Not authenticated", "AUTH_ERROR", 401);
    }

    const token = cleanJwtToken(data.session.access_token);
    if (!token) {
        throw new ApiError("Authentication token is missing", "AUTH_ERROR", 401);
    }

    return {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
    };
}

async function refreshAuthSession(): Promise<HeadersInit> {
    const { data, error } = await supabase.auth.refreshSession();

    if (error || !data.session) {
        await supabase.auth.signOut();
        throw new ApiError("Your session has expired. Please sign in again.", "AUTH_ERROR", 401);
    }

    const token = cleanJwtToken(data.session.access_token);
    if (!token) {
        throw new ApiError("Authentication token is missing", "AUTH_ERROR", 401);
    }

    return {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
    };
}

async function handleResponse<T>(response: Response): Promise<T> {
    if (response.status === 204) {
        return undefined as T;
    }

    const body = await response.json().catch(() => null);

    if (!response.ok) {
        const message = body?.error?.message ?? "An unexpected error occurred";
        const code = body?.error?.code ?? "UNKNOWN_ERROR";
        throw new ApiError(message, code, response.status);
    }

    return body as T;
}

/**
 * Executes a network request with automatic retry for server cold starts (Render sleep).
 * If the request fails with a network error or 502/503/504, waits 3 seconds and retries up to 2 times.
 */
async function requestWithRetry<T>(
    method: "GET" | "POST" | "PATCH" | "DELETE",
    path: string,
    body?: unknown,
    maxRetries = 2,
    delayMs = 3000
): Promise<T> {
    const url = buildUrl(path);

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
        try {
            let headers = await getAuthHeader();
            let response = await fetch(url, {
                method,
                headers,
                body: body !== undefined ? JSON.stringify(body) : undefined,
                credentials: "include",
            });

            // Handle 401 token refresh
            if (response.status === 401) {
                headers = await refreshAuthSession();
                response = await fetch(url, {
                    method,
                    headers,
                    body: body !== undefined ? JSON.stringify(body) : undefined,
                    credentials: "include",
                });
            }

            // If Render is cold-starting or temporarily sleeping (502, 503, 504)
            if ((response.status === 502 || response.status === 503 || response.status === 504) && attempt < maxRetries) {
                console.warn(
                    `[apiClient] Backend returned ${response.status} (likely cold starting). Retrying in ${delayMs / 1000}s... (Attempt ${attempt + 1}/${maxRetries})`
                );
                await new Promise((resolve) => setTimeout(resolve, delayMs));
                continue;
            }

            return await handleResponse<T>(response);
        } catch (error: unknown) {
            // Do not retry client 4xx errors
            if (error instanceof ApiError && error.statusCode < 500) {
                throw error;
            }

            // Retry network failures, timeouts, and connection aborts
            if (attempt < maxRetries) {
                console.warn(
                    `[apiClient] Request to ${path} failed (${error instanceof Error ? error.message : String(error)}). Server may be waking up. Retrying in ${delayMs / 1000}s... (Attempt ${attempt + 1}/${maxRetries})`
                );
                await new Promise((resolve) => setTimeout(resolve, delayMs));
                continue;
            }
            throw error;
        }
    }
    throw new ApiError("Server unreachable after retries", "NETWORK_ERROR", 503);
}

export const apiClient = {
    get<T>(path: string): Promise<T> {
        return requestWithRetry<T>("GET", path);
    },

    post<T>(path: string, body?: unknown): Promise<T> {
        return requestWithRetry<T>("POST", path, body);
    },

    patch<T>(path: string, body?: unknown): Promise<T> {
        return requestWithRetry<T>("PATCH", path, body);
    },

    delete<T>(path: string, body?: unknown): Promise<T> {
        return requestWithRetry<T>("DELETE", path, body);
    },
};
