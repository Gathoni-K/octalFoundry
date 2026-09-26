import { Request, Response, NextFunction } from "express";

    export class AppError extends Error {
    constructor(
        message: string,
        public statusCode: number,
        public code: string
    ) {
        super(message);
        this.name = "AppError";
    }
    }

    export class ValidationError extends AppError {
    constructor(message: string = "Invalid request data") {
        super(message, 400, "VALIDATION_ERROR");
    }
    }

    export class AuthError extends AppError {
    constructor(message: string = "Authentication required") {
        super(message, 401, "AUTH_ERROR");
    }
    }

    export class ForbiddenError extends AppError {
    constructor(message: string = "You do not have access to this resource") {
        super(message, 403, "FORBIDDEN");
    }
    }

    export class NotFoundError extends AppError {
    constructor(message: string = "Resource not found") {
        super(message, 404, "NOT_FOUND");
    }
    }

    export class ConflictError extends AppError {
    constructor(message: string = "Resource already exists") {
        super(message, 409, "CONFLICT");
    }
    }

    export class RateLimitError extends AppError {
    constructor(message: string = "Too many requests") {
        super(message, 429, "RATE_LIMIT");
    }
    }

    export class AIProviderError extends AppError {
    constructor(message: string = "AI provider request failed") {
        super(message, 502, "AI_PROVIDER_ERROR");
    }
    }

    export function errorHandler(
    err: unknown,
    _req: Request,
    res: Response,
    _next: NextFunction
    ): void {
    if (err instanceof AppError) {
        console.error(`[AppError: ${err.code}] ${err.message}`);
        res.status(err.statusCode).json({ error: { message: err.message, code: err.code } });
        return;
    }

    console.error("Unhandled error:", err);
    res.status(500).json({ error: { message: "Internal server error", code: "INTERNAL_ERROR" } });
    }