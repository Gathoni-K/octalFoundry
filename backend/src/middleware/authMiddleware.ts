import { Request, Response, NextFunction } from "express";
import { supabaseAdmin } from "../lib/supabaseAdmin.js";
import { AuthError } from "./errorHandler.js";

export type AuthenticatedRequest = Request & {
    user?: {
        id: string;
        email?: string;
        role: 'student' | 'admin' | 'publicViewer';
    };
};
const PUBLIC_PATHS = ["/health", "/favicon.ico"];

export async function authMiddleware(
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction
): Promise<void> {
    // If request was already authenticated earlier in the middleware stack, skip
    if (req.user) {
        next();
        return;
    }

    if (PUBLIC_PATHS.some(p => req.path === p || req.path.startsWith(p + '/'))) {
        next();
        return;
    }

    const rawAuthHeader = req.headers.authorization?.trim();
    if (!rawAuthHeader) {
        next(new AuthError("Missing or malformed authorization header"));
        return;
    }

    const [scheme, ...tokenParts] = rawAuthHeader.split(/\s+/);
    const token = tokenParts.join(" ").trim();

    if (!scheme || scheme.toLowerCase() !== "bearer" || !token) {
        console.warn(`[AuthMiddleware] Malformed Authorization header received on ${req.method} ${req.originalUrl}`);
        next(new AuthError("Missing or malformed authorization header"));
        return;
    }

    try {
        const { data, error } = await supabaseAdmin.auth.getUser(token);

        if (error || !data.user) {
            next(new AuthError("Invalid or expired token"));
            return;
        }

        req.user = {
            id: data.user.id,
            email: data.user.email,
            role: (
                (typeof data.user.app_metadata?.role === 'string' ? data.user.app_metadata.role : undefined)
                || (typeof data.user.user_metadata?.role === 'string' ? data.user.user_metadata.role : undefined)
                || 'student'
            ) as 'student' | 'admin' | 'publicViewer',
        };

        next();
    } catch (err) {
        console.error("Supabase token verification failed:", err);
        next(new AuthError("Invalid or expired token"));
    }
}