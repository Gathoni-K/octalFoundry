import { Response, NextFunction } from "express";
import { z } from "zod";
import { setPaceCheckpoint } from "../features/ai/roadmap/setPaceCheckpoint.js";
import { getCurrentPaceCheckpoint } from "../features/ai/roadmap/getCurrentPaceCheckpoint.js";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";
import { ValidationError } from "../middleware/errorHandler.js";

const setCheckpointRequestSchema = z.object({
    roadmapId: z.string().uuid(),
    checkpointMilestoneId: z.string().uuid(),
}).strict();


const getCheckpointParamsSchema = z.object({
    roadmapId: z.string().uuid(),
}).strict();

export async function setPaceCheckpointHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
    ): Promise<void> {
    const parsed = setCheckpointRequestSchema.safeParse(req.body);
    if (!parsed.success) {
        const firstIssue = parsed.error.issues[0];
        next(new ValidationError(`Invalid request body: ${firstIssue.path.join(".")} — ${firstIssue.message}`));
        return;
    }

    const userId = req.user!.id;

    try {
        const result = await setPaceCheckpoint({
        source: "student",
        userId,
        roadmapId: parsed.data.roadmapId,
        checkpointMilestoneId: parsed.data.checkpointMilestoneId,
        });

        res.status(201).json(result);
    } catch (err) {
        next(err);
    }
}

export async function getPaceCheckpointHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const parsedParams = getCheckpointParamsSchema.safeParse(req.params);
    if (!parsedParams.success) {
        next(new ValidationError("Invalid roadmap id"));
        return;
    }

    const userId = req.user!.id;

    try {
        const checkpoint = await getCurrentPaceCheckpoint(parsedParams.data.roadmapId, userId);
        res.status(200).json({ checkpoint });
    } catch (err) {
        next(err);
    }
}