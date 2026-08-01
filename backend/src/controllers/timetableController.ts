import { Response, NextFunction } from "express";
import { z } from "zod";
import { db } from "../db/client.js";
import { timetables } from "../db/schema/index.js";
import { eq } from "drizzle-orm";
import { supabaseAdmin } from "../lib/supabaseAdmin.js";
import { createTimetable } from "../features/ai/ocrGenerator/createTimetable.js";
import { confirmTimetableEntry } from "../features/ai/ocrGenerator/confirmTimetableEntry.js";
import { AuthenticatedRequest } from "../middlewares/authMiddleware.js";
import { ValidationError, ForbiddenError, NotFoundError, AppError } from "../middlewares/errorHandler.js";

const SIGNED_URL_EXPIRY_SECONDS = 60 * 10; // 10 minutes — enough for a user to view it

const createTimetableRequestSchema = z.object({
    sourceImagePath: z.string().min(1),
}).strict();

const confirmEntryRequestSchema = z.object({
    dayOfWeek: z.enum(["monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"]).optional(),
    startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/).optional(),
    endTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/).optional(),
    unitName: z.string().min(1).optional(),
    location: z.string().nullable().optional(),
}).strict();

export async function getTimetableImageUrlHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
    ): Promise<void> {
    const paramsSchema = z.object({ id: z.string().uuid() });
    const parsedParams = paramsSchema.safeParse(req.params);
    if (!parsedParams.success) {
        next(new ValidationError("Invalid timetable id"));
        return;
    }

    const userId = req.user!.id;

    try {
        const [timetable] = await db
            .select({ userId: timetables.userId, sourceImagePath: timetables.sourceImagePath })
            .from(timetables)
            .where(eq(timetables.id, parsedParams.data.id));

        if (!timetable) {
            next(new NotFoundError("Timetable not found"));
            return;
        }

        if (timetable.userId !== userId) {
            next(new ForbiddenError("You do not have access to this timetable"));
            return;
        }

        const { data, error } = await supabaseAdmin.storage
            .from("timetable-images")
            .createSignedUrl(timetable.sourceImagePath, SIGNED_URL_EXPIRY_SECONDS);

        if (error || !data) {
            next(new AppError("Failed to generate image link", 500, "STORAGE_ERROR"));
            return;
        }

        res.status(200).json({ signedUrl: data.signedUrl, expiresIn: SIGNED_URL_EXPIRY_SECONDS });
    } catch (err) {
        next(err);
    }
}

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
    const result = await createTimetable(userId, parsed.data.sourceImagePath);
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