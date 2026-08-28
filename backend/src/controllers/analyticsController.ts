import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";
import { getAnalyticsSummary } from "../services/analytics.services.js";

export async function getAnalyticsSummaryHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const userId = req.user!.id;
    try {
        const summary = await getAnalyticsSummary(userId);
        res.status(200).json(summary);
    } catch (err) {
        next(err);
    }
}
