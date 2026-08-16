import { Response, NextFunction } from "express";
import { getTodaysSyncContent } from "../features/ai/syncSprint/getTodaysSyncContent.js";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";

export async function getTodaysSyncContentHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const userId = req.user!.id;

    try {
        const results = await getTodaysSyncContent(userId);
        res.status(200).json(results);
    } catch (err) {
        next(err);
    }
}
