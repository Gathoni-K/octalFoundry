import { Request, Response, NextFunction } from "express";
import { jwtVerify } from "jose";
import { createSecretKey } from "crypto";
import { env } from "../config/env.js";
import { AuthError } from "./errorHandler.js";

export type AuthenticatedRequest = Request & {
    user?: {
        id: string;
        email?: string;
        role: 'student' | 'admin' | 'publicViewer';
    };
};
    const PUBLIC_PATHS = ["/health", "/api/users", "/auth/signup", "/auth/login", "/auth/register", "/auth/callback"];

    const secretKey = createSecretKey(Buffer.from(env.supabaseJwtSecret, "utf-8"));

    export async function authMiddleware(
    req: AuthenticatedRequest,
    _res: Response,
    next: NextFunction
    ): Promise<void> {
    if (PUBLIC_PATHS.some(p => req.path === p || req.path.startsWith(p + '/'))) {
        next();
        return;
    }

    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith("Bearer ")) {
        next(new AuthError("Missing or malformed authorization header"));
        return;
    }

    const token = authHeader.slice("Bearer ".length);

    try {

const { payload } = await jwtVerify(token, secretKey);

    if (!payload.sub) {
    next(new AuthError('Invalid token payload'));
    return;
    }

    req.user = {
    id: payload.sub,
    email: typeof payload.email === 'string' ? payload.email : undefined,
    role: (
        (typeof payload.app_metadata === 'object' && payload.app_metadata !== null && 'role' in payload.app_metadata ? (payload.app_metadata as any).role : undefined)
        || (typeof payload.user_metadata === 'object' && payload.user_metadata !== null && 'role' in payload.user_metadata ? (payload.user_metadata as any).role : undefined)
        || 'student'
    ) as 'student' | 'admin' | 'publicViewer',
    };

        next();
    } catch (err) {
        console.error("JWT Verification failed:", err);
        next(new AuthError("Invalid or expired token"));
    }
    }