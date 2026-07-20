import rateLimit from "express-rate-limit";
import { AuthenticatedRequest } from "./authMiddleware.js";
import { RateLimitError } from "./errorHandler.js";
import { NextFunction } from "express";

export const diagnosisRateLimit = rateLimit({
    windowMs: 60 * 1000,
    max: 5, // lower than submissions' 10/min — this is a real AI call, not a deterministic check
    keyGenerator: (req: AuthenticatedRequest) => req.user?.id ?? "anonymous",
    handler: (_req, _res, next: NextFunction) => {
        next(new RateLimitError("Too many diagnosis requests — please wait a moment"));
    },
    standardHeaders: true,
    legacyHeaders: false,
});