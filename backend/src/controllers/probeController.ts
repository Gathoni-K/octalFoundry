import { Response, NextFunction } from "express";
import { z } from "zod";
import { generateAndStoreProbe } from "../features/ai/syncProbe/generateAndStoreProbe.js";
import { submitProbeResponse } from "../features/ai/syncProbe/submitProbeResponse.js";
import { getConceptMastery } from "../features/ai/syncProbe/getConceptMastery.js";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";
import { ValidationError } from "../middleware/errorHandler.js";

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
        const probes = await generateAndStoreProbe(userId);
        res.status(200).json(probes);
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
