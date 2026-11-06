import { Response, NextFunction } from "express";
import { z } from "zod";
import { submitForRouting, abandonProblemAttempt } from "../routing/submitForRouting.js";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";
import { ValidationError } from "../middleware/errorHandler.js";

const SUPPORTED_LANGUAGES = [
    "javascript", "typescript", "python", "java", "php", "c", "cpp", "csharp",
] as const;

const submitRequestSchema = z.discriminatedUnion("submissionType", [
    z.object({
        submissionType: z.literal("code"),
        milestoneId: z.string().uuid().optional(),
        problemStatement: z.string().max(2000).optional(),
        content: z.string().min(1),
        expectedAnswer: z.string().optional(),
        language: z.enum(SUPPORTED_LANGUAGES),
    }).strict(),
    z.object({
        submissionType: z.literal("math"),
        milestoneId: z.string().uuid().optional(),
        problemStatement: z.string().min(1).max(2000),
        sourceImagePath: z.string().min(1),
        expectedAnswer: z.string().min(1),
    }).strict(),
    ]);

    const abandonRequestSchema = z.object({
    problemAttemptId: z.string().uuid(),
    });

    export async function submitSubmissionHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
    ): Promise<void> {
    const parsed = submitRequestSchema.safeParse(req.body);
    if (!parsed.success) {
        const firstIssue = parsed.error.issues[0];
        next(new ValidationError(`Invalid request body: ${firstIssue.path.join(".")} — ${firstIssue.message}`));
        return;
    }

    const userId = req.user!.id;

    try {
        const result = await submitForRouting({ userId, ...parsed.data });
        res.status(201).json(result);
    } catch (err) {
        next(err);
    }
    }

    export async function abandonProblemAttemptHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
    ): Promise<void> {
    const parsed = abandonRequestSchema.safeParse(req.params);
    if (!parsed.success) {
        next(new ValidationError("Invalid problem attempt id"));
        return;
    }

    const userId = req.user!.id;

    try {
        await abandonProblemAttempt(userId, parsed.data.problemAttemptId);
        res.status(204).send();
    } catch (err) {
        next(err);
    }
}