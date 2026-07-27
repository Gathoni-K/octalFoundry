import { Response, NextFunction } from "express";
import { z } from "zod";
import { createTimetable } from "../ai/ocrGenerator/createTimetable.js";
import { confirmTimetableEntry } from "../ai/ocrGenerator/confirmTimetableEntry.js";
import { AuthenticatedRequest } from "../middlewares/authMiddleware.js";
import { ValidationError } from "../middlewares/errorHandler.js";

const createTimetableRequestSchema = z.object({
    sourceImageUrl: z.string().url(),
}).strict();

const confirmEntryRequestSchema = z.object({
    dayOfWeek: z.enum(["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]).optional(),
    startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/).optional(),
    endTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/).optional(),
    unitName: z.string().min(1).optional(),
    location: z.string().nullable().optional(),
}).strict();

export async function createTimetableHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
    ): Promise<void> {
    const parsed = createTimetableRequestSchema.safeParse(req.body);
    if (!parsed.success) {
        const firstIssue = parsed.error.issues[0];
        next(new ValidationError(`Invalid request body: ${firstIssue.path.join(".")} — ${firstIssue.message}`));
        return;
    }

    const userId = req.user!.id;

    try {
        const result = await createTimetable(userId, parsed.data.sourceImageUrl);
        res.status(201).json(result);
    } catch (err) {
        next(err);
    }
}

export async function confirmTimetableEntryHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
    ): Promise<void> {
    const paramsSchema = z.object({ entryId: z.string().uuid() });
    const parsedParams = paramsSchema.safeParse(req.params);
    if (!parsedParams.success) {
        next(new ValidationError("Invalid entry id"));
        return;
    }

    const parsedBody = confirmEntryRequestSchema.safeParse(req.body ?? {});
    if (!parsedBody.success) {
        const firstIssue = parsedBody.error.issues[0];
        next(new ValidationError(`Invalid request body: ${firstIssue.path.join(".")} — ${firstIssue.message}`));
        return;
    }

    const userId = req.user!.id;

    try {
        await confirmTimetableEntry(userId, parsedParams.data.entryId, parsedBody.data);
        res.status(204).send();
    } catch (err) {
        next(err);
    }
}