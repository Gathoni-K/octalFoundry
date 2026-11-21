import { Response, NextFunction } from "express";
import { z } from "zod";
import { generateAndStoreProbe } from "../features/ai/syncProbe/generateAndStoreProbe.js";
import { submitProbeResponse } from "../features/ai/syncProbe/submitProbeResponse.js";
import { getConceptMastery } from "../features/ai/syncProbe/getConceptMastery.js";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";
import { ValidationError } from "../middleware/errorHandler.js";
import { db } from "../db/client.js";
import { conceptProbes } from "../db/schema/syncProbe/conceptProbes.js";
import { milestones } from "../db/schema/roadmap/milestones.js";
import { eq, and, gte } from "drizzle-orm";

const submitProbeResponseSchema = z.object({
    probeId: z.string().uuid(),
    response: z.string().min(1),
}).strict();

export async function getTodaysProbeHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const userId = req.user!.id;
    try {
        const startOfDay = new Date();
        startOfDay.setHours(0, 0, 0, 0);

        // Fast path: check if probe was already generated today
        const existingProbes = await db
            .select({
                id: conceptProbes.id,
                userId: conceptProbes.userId,
                milestoneId: conceptProbes.milestoneId,
                question: conceptProbes.question,
                response: conceptProbes.response,
                assessment: conceptProbes.assessment,
                remark: conceptProbes.remark,
                misconception: conceptProbes.misconception,
                createdAt: conceptProbes.createdAt,
                answeredAt: conceptProbes.answeredAt,
                milestoneTitle: milestones.title,
            })
            .from(conceptProbes)
            .innerJoin(milestones, eq(conceptProbes.milestoneId, milestones.id))
            .where(
                and(
                    eq(conceptProbes.userId, userId),
                    gte(conceptProbes.createdAt, startOfDay)
                )
            );

        if (existingProbes.length > 0) {
            res.status(200).json(existingProbes);
            return;
        }

        // If explicitly requested to wait (e.g. background polling or test)
        if (req.query.wait === "true" || req.body?.wait === true) {
            const probes = await generateAndStoreProbe(userId);
            res.status(200).json(probes);
            return;
        }

        // Defer AI Generation: kick off in background without blocking dashboard load
        void generateAndStoreProbe(userId).catch((err) => {
            console.error("Deferred probe generation failed:", err);
        });

        // Return pending status immediately to unblock the dashboard network waterfall
        res.status(200).json({ status: "pending", message: "Generating your daily probe...", probes: [] });
    } catch (err) {
        next(err);
    }
}

export async function submitProbeResponseHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const parsed = submitProbeResponseSchema.safeParse({
        probeId: req.params.probeId,
        response: req.body.response
    });
    
    if (!parsed.success) {
        const firstIssue = parsed.error.issues[0];
        next(new ValidationError(`Invalid request: ${firstIssue.path.join(".")} — ${firstIssue.message}`));
        return;
    }

    const userId = req.user!.id;
    const { probeId, response } = parsed.data;

    try {
        const updatedProbe = await submitProbeResponse(probeId, userId, response);
        res.status(200).json(updatedProbe);
    } catch (err) {
        next(err);
    }
}

export async function getConceptMasteryHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const userId = req.user!.id;
    try {
        const concepts = await getConceptMastery(userId);
        res.status(200).json(concepts);
    } catch (err) {
        next(err);
    }
}
