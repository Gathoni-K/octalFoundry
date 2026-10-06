import { supabase } from "./supabaseClient";

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL;

if (!API_BASE_URL) {
    throw new Error("Missing VITE_API_BASE_URL environment variable");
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

    return {
        Authorization: `Bearer ${data.session.access_token}`,
        "Content-Type": "application/json",
    };
    }

async function refreshAuthSession(): Promise<HeadersInit> {
    const { data, error } = await supabase.auth.refreshSession();

    if (error || !data.session) {
        await supabase.auth.signOut();
        throw new ApiError("Your session has expired. Please sign in again.", "AUTH_ERROR", 401);
    }

    return {
        Authorization: `Bearer ${data.session.access_token}`,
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
        let response = await fetch(`${API_BASE_URL}${path}`, { method: "GET", headers });
        if (response.status === 401) {
            response = await fetch(`${API_BASE_URL}${path}`, {
                method: "GET",
                headers: await refreshAuthSession(),
            });
        }
        return handleResponse<T>(response);
    },

    async post<T>(path: string, body?: unknown): Promise<T> {
        const headers = await getAuthHeader();
        let response = await fetch(`${API_BASE_URL}${path}`, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        });
        if (response.status === 401) {
            response = await fetch(`${API_BASE_URL}${path}`, {
                method: "POST",
                headers: await refreshAuthSession(),
                body: JSON.stringify(body),
            });
        }
        return handleResponse<T>(response);
    },

    async patch<T>(path: string, body?: unknown): Promise<T> {
        const headers = await getAuthHeader();
        let response = await fetch(`${API_BASE_URL}${path}`, {
        method: "PATCH",
        headers,
        body: body ? JSON.stringify(body) : undefined,
        });
        if (response.status === 401) {
            response = await fetch(`${API_BASE_URL}${path}`, {
                method: "PATCH",
                headers: await refreshAuthSession(),
                body: body ? JSON.stringify(body) : undefined,
            });
        }
        return handleResponse<T>(response);
    },
};