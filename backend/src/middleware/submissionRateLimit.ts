import rateLimit from "express-rate-limit";
import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "./authMiddleware.js";
import { RateLimitError } from "./errorHandler.js";

export const submissionRateLimit = rateLimit({
    windowMs: 60 * 1000, 
    max: 10, 
    keyGenerator: (req: AuthenticatedRequest) => req.user?.id ?? "anonymous",
    handler: (_req, _res, next: NextFunction) => {
        next(new RateLimitError("Too many submissions — please wait a moment before trying again"));
    },
    standardHeaders: true,
    legacyHeaders: false,
});