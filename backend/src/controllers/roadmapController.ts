
import { Response, NextFunction } from "express";
import { z } from "zod";
import { createRoadmap } from "../features/ai/roadmap/createRoadmap.js";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";
import { ValidationError } from "../middleware/errorHandler.js";
import { db } from "../db/client.js";
import { roadmap } from "../db/schema/roadmap/roadmap.js";
import { milestones } from "../db/schema/roadmap/milestones.js";
import { eq, and, asc } from "drizzle-orm";
import { AppError } from "../middleware/errorHandler.js";

const createRoadmapRequestSchema = z.object({
    topic: z.string().min(1).max(200),
});

const roadmapParamsSchema = z.object({
    roadmapId: z.string().uuid(),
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

export async function getActiveRoadmapHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const userId = req.user!.id;
    try {
        const [activeRoadmap] = await db
            .select()
            .from(roadmap)
            .where(and(eq(roadmap.userId, userId), eq(roadmap.status, "active")))
            .limit(1);

        if (!activeRoadmap) {
            res.status(200).json(null);
            return;
        }
        res.status(200).json(activeRoadmap);
    } catch (err) {
        next(err);
    }
}

export async function getMilestonesHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const parsed = roadmapParamsSchema.safeParse(req.params);
    if (!parsed.success) {
        next(new ValidationError("Invalid roadmap id"));
        return;
    }

    const userId = req.user!.id;

    try {
        // Verify ownership
        const [roadmapRow] = await db
            .select({ userId: roadmap.userId })
            .from(roadmap)
            .where(eq(roadmap.id, parsed.data.roadmapId));

        if (!roadmapRow) {
            throw new AppError("Roadmap not found", 404, "NOT_FOUND");
        }
        if (roadmapRow.userId !== userId) {
            throw new AppError("You do not have access to this roadmap", 403, "FORBIDDEN");
        }

        const rows = await db
            .select()
            .from(milestones)
            .where(eq(milestones.roadmapId, parsed.data.roadmapId))
            .orderBy(asc(milestones.order));

        res.status(200).json(rows);
    } catch (err) {
        next(err);
    }
}

export async function retryRoadmapHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const parsed = roadmapParamsSchema.safeParse(req.params);
    if (!parsed.success) {
        next(new ValidationError("Invalid roadmap id"));
        return;
    }

    const userId = req.user!.id;

    try {
        const { retryRoadmap } = await import("../features/ai/roadmap/createRoadmap.js");
        const roadmapId = await retryRoadmap(userId, parsed.data.roadmapId);
        res.status(200).json({ roadmapId });
    } catch (err) {
        next(err);
    }
}