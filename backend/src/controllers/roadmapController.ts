
import { Response, NextFunction } from "express";
import { z } from "zod";
import { createRoadmap } from "../features/ai/roadmap/createRoadmap.js";
import { AuthenticatedRequest } from "../middlewares/authMiddleware.js";
import { ValidationError } from "../middlewares/errorHandler.js";

const createRoadmapRequestSchema = z.object({
    topic: z.string().min(1).max(200),
});

export async function createRoadmapHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
    ): Promise<void> {
    const parsed = createRoadmapRequestSchema.safeParse(req.body);
    if (!parsed.success) {
        const firstIssue = parsed.error.issues[0];
        next(new ValidationError(`Invalid request body: ${firstIssue.path.join(".")} — ${firstIssue.message}`));
        return;
    }

    const userId = req.user!.id;

    try {
        const roadmapId = await createRoadmap(userId, parsed.data.topic);
        res.status(201).json({ roadmapId });
    } catch (err) {
        next(err);
    }
}