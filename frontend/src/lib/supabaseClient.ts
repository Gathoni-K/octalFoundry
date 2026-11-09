import { createClient } from "@supabase/supabase-js";

function sanitizeUrl(rawUrl: string | undefined): string {
    if (!rawUrl) return "";
    return rawUrl.trim().replace(/^["']|["']$/g, "").replace(/\/+$/, "");
}

function sanitizeJwtKey(rawKey: string | undefined): string {
    if (!rawKey) return "";
    const trimmed = rawKey.trim().replace(/^["']|["']$/g, "");
    // Standard JWT has three dot-separated Base64URL segments (header.payload.signature)
    const jwtMatch = trimmed.match(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+/);
    if (jwtMatch) {
        return jwtMatch[0];
    }
    // Fallback: take first whitespace-separated segment
    return trimmed.split(/\s+/)[0];
}

const supabaseUrl = sanitizeUrl(import.meta.env.VITE_SUPABASE_URL);
const supabaseAnonKey = sanitizeJwtKey(import.meta.env.VITE_SUPABASE_ANON_KEY);

if (!supabaseUrl || !supabaseAnonKey) {
    throw new Error("Missing Supabase environment variables (VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY)");
}

export const supabase = createClient(supabaseUrl, supabaseAnonKey);
