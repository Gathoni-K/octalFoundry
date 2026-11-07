import { Response, NextFunction } from "express";
import { z } from "zod";
import { db } from "../db/client.js";
import { timetables, timetableEntries } from "../db/schema/index.js";
import { eq, inArray } from "drizzle-orm";
import { supabaseAdmin } from "../lib/supabaseAdmin.js";
import { createTimetable } from "../features/ai/ocrGenerator/createTimetable.js";
import { confirmTimetableEntry } from "../features/ai/ocrGenerator/confirmTimetableEntry.js";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";
import { ValidationError, ForbiddenError, NotFoundError, AppError } from "../middleware/errorHandler.js";

const SIGNED_URL_EXPIRY_SECONDS = 60 * 10; // 10 minutes — enough for a user to view it

/**
 * GET /api/timetable/entries
 * Returns all timetable entries for the authenticated user, across all their active timetables.
 * This powers the persistent "Preview Analysis" panel on the Timetable page.
 */
export async function getMyTimetableEntriesHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const userId = req.user!.id;
    try {
        // Fetch all active timetables owned by this user
        const userTimetables = await db
            .select({ id: timetables.id })
            .from(timetables)
            .where(eq(timetables.userId, userId));

        if (userTimetables.length === 0) {
            res.status(200).json([]);
            return;
        }

        const timetableIds = userTimetables.map((t) => t.id);

        // Fetch all entries belonging to any of those timetables
        const entries = await db
            .select()
            .from(timetableEntries)
            .where(inArray(timetableEntries.timetableId, timetableIds));

        res.status(200).json(entries);
    } catch (err) {
        next(err);
    }
}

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