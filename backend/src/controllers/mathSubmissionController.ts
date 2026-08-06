import { Response, NextFunction } from "express";
import { z } from "zod";
import { confirmMathSubmissionStep } from "../features/ai/mathOcr/confirmMathSubmissionStep.js";
import { AuthenticatedRequest } from "../middlewares/authMiddleware.js";
import { ValidationError } from "../middlewares/errorHandler.js";

const confirmMathStepRequestSchema = z.object({
    content: z.string().optional(),
    confidence: z.enum(["low", "medium", "high"]).optional(),
}).strict();

export async function confirmMathSubmissionStepHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const paramsSchema = z.object({ stepId: z.string().uuid() });
    const parsedParams = paramsSchema.safeParse(req.params);
    if (!parsedParams.success) {
        next(new ValidationError("Invalid step id"));
        return;
    }

    const parsedBody = confirmMathStepRequestSchema.safeParse(req.body ?? {});
    if (!parsedBody.success) {
        const firstIssue = parsedBody.error.issues[0];
        next(new ValidationError(`Invalid request body: ${firstIssue.path.join(".")} — ${firstIssue.message}`));
        return;
    }

    const userId = req.user!.id;

    try {
        await confirmMathSubmissionStep(userId, parsedParams.data.stepId, parsedBody.data);
        res.status(204).send();
    } catch (err) {
        next(err);
    }
}
