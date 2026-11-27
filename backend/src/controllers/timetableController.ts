import { Response, NextFunction } from "express";
import { z } from "zod";
import { sql, eq, and } from "drizzle-orm";
import { withUserAuth } from "../db/withUserAuth.js";
import { timetableSessions, units } from "../db/schema/index.js";
import { timetableEntries } from "../db/schema/index.js";
import { supabaseAdmin } from "../lib/supabaseAdmin.js";
import { createTimetable } from "../features/ai/ocrGenerator/createTimetable.js";
import { confirmTimetableEntry } from "../features/ai/ocrGenerator/confirmTimetableEntry.js";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";
import {
    ValidationError,
    ForbiddenError,
    NotFoundError,
    AppError,
} from "../middleware/errorHandler.js";
import { toHHmm } from "../lib/timeHelpers.js";

const SIGNED_URL_EXPIRY_SECONDS = 60 * 10;

// ─── Zod helpers ────────────────────────────────────────────────────────────

const uuidParam = z.object({ id: z.string().uuid() });

const dayEnum = z.enum([
    "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
]);

const timeHHmm = z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Must be HH:mm");
const dateYMD = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD");
const categoryEnum = z.enum(["lecture", "tutorial", "lab", "seminar", "other"]);

const confirmEntryRequestSchema = z.object({
    dayOfWeek: dayEnum.optional(),
    startTime: timeHHmm.optional(),
    endTime: timeHHmm.optional(),
    unitName: z.string().min(1).optional(),
    location: z.string().nullable().optional(),
    instructor: z.string().nullable().optional(),
    category: categoryEnum.optional(),
}).strict();

const createTimetableRequestSchema = z.object({
    sourceImagePath: z.string().min(1),
    academicTerm: z.string().optional(),
}).strict();

// ─── GET /api/timetable/entries ──────────────────────────────────────────────

/**
 * Returns all active sessions for the authenticated user.
 * - id:              session id (source of truth)
 * - legacyEntryId:   linked timetable_entries row id (may be null for manual sessions)
 * - startTime/endTime: HH:mm
 * - certainty:        read from field_confidence.row_level, falls back to "medium"
 */
export async function getMyTimetableEntriesHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const userId = req.user!.id;
    try {
        const rows = await withUserAuth(userId, async (tx) =>
            tx
                .select({
                    id: timetableSessions.id,
                    timetableId: timetableSessions.timetableId,
                    legacyEntryId: timetableSessions.legacyEntryId,
                    dayOfWeek: timetableSessions.dayOfWeek,
                    startTime: timetableSessions.startTime,
                    endTime: timetableSessions.endTime,
                    unitName: units.name,
                    location: timetableSessions.venue,
                    instructor: timetableSessions.instructor,
                    moduleType: timetableSessions.category,
                    fieldConfidence: timetableSessions.fieldConfidence,
                    reviewStatus: timetableSessions.reviewStatus,
                    userEdited: timetableSessions.userEdited,
                    originalValues: timetableSessions.originalValues,
                })
                .from(timetableSessions)
                .innerJoin(units, eq(timetableSessions.unitId, units.id))
                .where(
                    and(
                        eq(timetableSessions.userId, userId),
                        eq(timetableSessions.isActive, true)
                    )
                )
                .orderBy(timetableSessions.dayOfWeek, timetableSessions.startTime)
        );

        res.status(200).json(
            rows.map((r) => ({
                id: r.id,
                timetableId: r.timetableId,
                legacyEntryId: r.legacyEntryId,
                dayOfWeek: r.dayOfWeek,
                startTime: toHHmm(r.startTime),
                endTime: toHHmm(r.endTime),
                unitName: r.unitName,
                location: r.location,
                instructor: r.instructor,
                moduleType: r.moduleType,
                certainty: (r.fieldConfidence as Record<string, string> | null)?.row_level ?? "medium",
                confirmed: r.reviewStatus === "confirmed",
                userEdited: r.userEdited,
                fieldConfidence: r.fieldConfidence,
                reviewStatus: r.reviewStatus,
                original_values: r.originalValues,
            }))
        );
    } catch (err) {
        next(err);
    }
}

// ─── GET /api/timetable/timetables/:id/image-url ─────────────────────────────

export async function getTimetableImageUrlHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const parsedParams = uuidParam.safeParse(req.params);
    if (!parsedParams.success) {
        next(new ValidationError("Invalid timetable id"));
        return;
    }

    const userId = req.user!.id;

    try {
        const [timetable] = await (await import("../db/client.js")).db
            .select({ userId: (await import("../db/schema/index.js")).timetables.userId, sourceImagePath: (await import("../db/schema/index.js")).timetables.sourceImagePath })
            .from((await import("../db/schema/index.js")).timetables)
            .where(eq((await import("../db/schema/index.js")).timetables.id, parsedParams.data.id));

        if (!timetable) { next(new NotFoundError("Timetable not found")); return; }
        if (timetable.userId !== userId) { next(new ForbiddenError("You do not have access to this timetable")); return; }

        const { data, error } = await supabaseAdmin.storage
            .from("timetable-images")
            .createSignedUrl(timetable.sourceImagePath, SIGNED_URL_EXPIRY_SECONDS);

        if (error || !data) { next(new AppError("Failed to generate image link", 500, "STORAGE_ERROR")); return; }

        res.status(200).json({ signedUrl: data.signedUrl, expiresIn: SIGNED_URL_EXPIRY_SECONDS });
    } catch (err) {
        next(err);
    }
}

// ─── POST /api/timetable/timetables ──────────────────────────────────────────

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

    try {
        const result = await createTimetable(
            req.user!.id,
            parsed.data.sourceImagePath,
            parsed.data.academicTerm
        );
        res.status(201).json(result);
    } catch (err) {
        next(err);
    }
}

// ─── PATCH /api/timetable/timetable-entries/:entryId/confirm  (legacy route)
//      PATCH /api/timetable/sessions/:id/confirm               (new route)
// Both hit the same handler; `:entryId` and `:id` are unified as `id`.
// The service layer accepts either a session UUID or a legacy_entry_id UUID.

export async function confirmTimetableEntryHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    // Support both old `:entryId` and new `:id` param names
    const rawId = req.params.id ?? req.params.entryId;
    const parsedParams = z.object({ id: z.string().uuid() }).safeParse({ id: rawId });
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

    try {
        await confirmTimetableEntry(req.user!.id, parsedParams.data.id, parsedBody.data);
        res.status(204).send();
    } catch (err) {
        next(err);
    }
}
