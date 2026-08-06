import rateLimit from "express-rate-limit";
import { NextFunction } from "express";
import { AuthenticatedRequest } from "./authMiddleware.js";
import { RateLimitError } from "./errorHandler.js";

export const mathSubmissionRateLimit = rateLimit({
    windowMs: 60 * 60 * 1000,
    max: 3,
    keyGenerator: (req: AuthenticatedRequest) => req.user?.id ?? "anonymous",
    handler: (_req, _res, next: NextFunction) => {
        next(new RateLimitError("Too many math submissions — please wait before trying again"));
    },
    standardHeaders: true,
    legacyHeaders: false,
});
