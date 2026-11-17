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

export const apiClient = {
    async get<T>(path: string): Promise<T> {
        const headers = await getAuthHeader();
        let response = await fetch(buildUrl(path), { method: "GET", headers, credentials: "include" });
        if (response.status === 401) {
            response = await fetch(buildUrl(path), {
                method: "GET",
                headers: await refreshAuthSession(),
                credentials: "include",
            });
        }
        return handleResponse<T>(response);
    },

    async post<T>(path: string, body?: unknown): Promise<T> {
        const headers = await getAuthHeader();
        let response = await fetch(buildUrl(path), {
            method: "POST",
            headers,
            body: JSON.stringify(body),
            credentials: "include",
        });
        if (response.status === 401) {
            response = await fetch(buildUrl(path), {
                method: "POST",
                headers: await refreshAuthSession(),
                body: JSON.stringify(body),
                credentials: "include",
            });
        }
        return handleResponse<T>(response);
    },

    async patch<T>(path: string, body?: unknown): Promise<T> {
        const headers = await getAuthHeader();
        let response = await fetch(buildUrl(path), {
            method: "PATCH",
            headers,
            body: body ? JSON.stringify(body) : undefined,
            credentials: "include",
        });
        if (response.status === 401) {
            response = await fetch(buildUrl(path), {
                method: "PATCH",
                headers: await refreshAuthSession(),
                body: body ? JSON.stringify(body) : undefined,
                credentials: "include",
            });
        }
        return handleResponse<T>(response);
    },

    async delete<T>(path: string, body?: unknown): Promise<T> {
        const headers = await getAuthHeader();
        let response = await fetch(buildUrl(path), {
            method: "DELETE",
            headers,
            body: body ? JSON.stringify(body) : undefined,
            credentials: "include",
        });
        if (response.status === 401) {
            response = await fetch(buildUrl(path), {
                method: "DELETE",
                headers: await refreshAuthSession(),
                body: body ? JSON.stringify(body) : undefined,
                credentials: "include",
            });
        }
        return handleResponse<T>(response);
    },
};
