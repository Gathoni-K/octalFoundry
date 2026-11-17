import { Response, NextFunction } from "express";
import { z } from "zod";
import { sql, eq, and } from "drizzle-orm";
import { withUserAuth } from "../db/withUserAuth.js";
import { timetableSessions, units } from "../db/schema/index.js";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";
import { ValidationError, NotFoundError, AppError } from "../middleware/errorHandler.js";
import { toHHmm } from "../lib/timeHelpers.js";

// ─── Shared Zod primitives ────────────────────────────────────────────────────

const uuidParam = z.object({ id: z.string().uuid() });
const dateYMD = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD");
const timeHHmm = z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/, "Must be HH:mm");
const dayEnum = z.enum([
    "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
]);
const categoryEnum = z.enum(["lecture", "tutorial", "lab", "seminar", "other"]);

// ─── POST /api/timetable/sessions ────────────────────────────────────────────

const createSessionSchema = z
    .object({
        unitName: z.string().min(1).max(255),
        unitCode: z.string().max(32).optional(),
        dayOfWeek: dayEnum,
        startTime: timeHHmm,
        endTime: timeHHmm,
        venue: z.string().nullable().optional(),
        instructor: z.string().nullable().optional(),
        category: categoryEnum.default("other"),
    })
    .strict()
    .refine((d) => d.endTime > d.startTime, {
        message: "endTime must be after startTime",
        path: ["endTime"],
    });

export async function createSessionHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const parsed = createSessionSchema.safeParse(req.body);
    if (!parsed.success) {
        next(new ValidationError(parsed.error.issues[0].message));
        return;
    }

    const userId = req.user!.id;
    const d = parsed.data;

    try {
        const result = await withUserAuth(userId, async (tx) => {
            // Upsert the unit
            await tx.execute(sql`
                INSERT INTO public.units (user_id, name, code)
                VALUES (${userId}::uuid, ${d.unitName}, ${d.unitCode ?? null})
                ON CONFLICT (user_id, name) DO UPDATE SET code = EXCLUDED.code
            `);

            const [unit] = await tx
                .select({ id: units.id })
                .from(units)
                .where(and(eq(units.userId, userId), eq(units.name, d.unitName)));

            const [session] = await tx
                .insert(timetableSessions)
                .values({
                    unitId: unit.id,
                    userId,
                    dayOfWeek: d.dayOfWeek,
                    startTime: d.startTime,
                    endTime: d.endTime,
                    venue: d.venue ?? null,
                    instructor: d.instructor ?? null,
                    category: d.category,
                    source: "manual",
                    reviewStatus: "confirmed", // manual sessions start confirmed
                    fieldConfidence: {},
                    originalValues: {
                        unit_name: d.unitName,
                        day_of_week: d.dayOfWeek,
                        start_time: d.startTime,
                        end_time: d.endTime,
                        venue: d.venue ?? null,
                        instructor: d.instructor ?? null,
                    },
                })
                .returning();

            return { session, unitId: unit.id };
        });

        res.status(201).json({
            id: result.session.id,
            unitId: result.unitId,
            unitName: d.unitName,
            dayOfWeek: result.session.dayOfWeek,
            startTime: toHHmm(result.session.startTime),
            endTime: toHHmm(result.session.endTime),
            venue: result.session.venue,
            category: result.session.category,
            source: result.session.source,
            reviewStatus: result.session.reviewStatus,
        });
    } catch (err) {
        next(err);
    }
}

// ─── DELETE /api/timetable/sessions/:id ──────────────────────────────────────

export async function deleteSessionHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const params = uuidParam.safeParse(req.params);
    if (!params.success) { next(new ValidationError("Invalid session id")); return; }

    const userId = req.user!.id;

    try {
        const updated = await withUserAuth(userId, async (tx) =>
            tx
                .update(timetableSessions)
                .set({ isActive: false, updatedAt: new Date() })
                .where(
                    and(
                        sql`(${timetableSessions.id} = ${params.data.id}::uuid OR ${timetableSessions.legacyEntryId} = ${params.data.id}::uuid)`,
                        eq(timetableSessions.userId, userId)
                    )
                )
                .returning({ id: timetableSessions.id })
        );

        if (updated.length === 0) { next(new NotFoundError("Session not found")); return; }

        res.status(204).send();
    } catch (err) {
        next(err);
    }
}

// ─── PATCH /api/timetable/sessions/:id ───────────────────────────────────────

const patchSessionSchema = z
    .object({
        scope: z.enum(["all_future", "this_week"]),
        weekOf: dateYMD.optional(),
        changes: z
            .object({
                unitName: z.string().min(1).optional(),
                dayOfWeek: dayEnum.optional(),
                startTime: timeHHmm.optional(),
                endTime: timeHHmm.optional(),
                newDate: dateYMD.optional(),
                venue: z.string().nullable().optional(),
                category: categoryEnum.optional(),
                note: z.string().max(500).optional(),
            })
            .strict(),
    })
    .strict()
    .refine((d) => !(d.scope === "this_week" && !d.weekOf), {
        message: "weekOf (YYYY-MM-DD) is required when scope is 'this_week'",
        path: ["weekOf"],
    });

export async function patchSessionHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const params = uuidParam.safeParse(req.params);
    if (!params.success) { next(new ValidationError("Invalid session id")); return; }

    const parsed = patchSessionSchema.safeParse(req.body);
    if (!parsed.success) {
        next(new ValidationError(parsed.error.issues[0].message));
        return;
    }

    const userId = req.user!.id;
    const { scope, weekOf, changes } = parsed.data;

    // Translate frontend field names → SQL-side names for apply_session_change
    const sqlChanges: Record<string, unknown> = {};
    if (changes.unitName)              sqlChanges.unit_name  = changes.unitName;
    if (changes.dayOfWeek)             sqlChanges.day_of_week = changes.dayOfWeek;
    if (changes.startTime)             sqlChanges.start_time  = changes.startTime;
    if (changes.endTime)               sqlChanges.end_time    = changes.endTime;
    if (changes.newDate)               sqlChanges.new_date    = changes.newDate;
    if (changes.venue !== undefined)   sqlChanges.venue       = changes.venue;
    if (changes.category)              sqlChanges.category    = changes.category;
    if (changes.note !== undefined)    sqlChanges.note        = changes.note;

    try {
        const result = await withUserAuth(userId, async (tx) => {
            const rows = await tx.execute<{ res: { success: boolean; scope: string; occurrence_date?: string } }>(sql`
                SELECT public.apply_session_change(
                    ${params.data.id}::uuid,
                    ${scope},
                    ${JSON.stringify(sqlChanges)}::jsonb,
                    ${weekOf ?? null}::date
                ) AS res
            `);
            return rows[0]?.res;
        });

        if (!result?.success) {
            throw new AppError("apply_session_change returned unsuccessful", 500, "INTERNAL_ERROR");
        }

        res.status(200).json({
            success: true,
            scope: result.scope,
            occurrenceDate: result.occurrence_date ?? null,
        });
    } catch (err: any) {
        if (err?.message?.includes("not found or access denied")) {
            next(new NotFoundError("Session not found"));
        } else {
            next(err);
        }
    }
}

// ─── POST /api/timetable/sessions/:id/cancel ─────────────────────────────────

const cancelSessionSchema = z.object({
    date: dateYMD,
    note: z.string().max(500).optional(),
}).strict();

export async function cancelSessionHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const params = uuidParam.safeParse(req.params);
    if (!params.success) { next(new ValidationError("Invalid session id")); return; }

    const parsed = cancelSessionSchema.safeParse(req.body);
    if (!parsed.success) {
        next(new ValidationError(parsed.error.issues[0].message));
        return;
    }

    const userId = req.user!.id;

    try {
        const result = await withUserAuth(userId, async (tx) => {
            const rows = await tx.execute<{ res: { success: boolean; session_id: string; cancelled_date: string } }>(sql`
                SELECT public.cancel_occurrence(
                    ${params.data.id}::uuid,
                    ${parsed.data.date}::date
                ) AS res
            `);
            return rows[0]?.res;
        });

        if (!result?.success) throw new AppError("cancel_occurrence failed", 500, "INTERNAL_ERROR");

        res.status(200).json({
            success: true,
            sessionId: result.session_id,
            cancelledDate: result.cancelled_date,
        });
    } catch (err: any) {
        if (err?.message?.includes("not found or access denied")) {
            next(new NotFoundError("Session not found"));
        } else {
            next(err);
        }
    }
}

// ─── POST /api/timetable/sessions/:id/revert ─────────────────────────────────

export async function revertSessionHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const params = uuidParam.safeParse(req.params);
    if (!params.success) { next(new ValidationError("Invalid session id")); return; }

    const userId = req.user!.id;

    try {
        const result = await withUserAuth(userId, async (tx) => {
            const rows = await tx.execute<{ res: { success: boolean; session_id: string; reverted: boolean } }>(sql`
                SELECT public.revert_session(${params.data.id}::uuid) AS res
            `);
            return rows[0]?.res;
        });

        if (!result?.success) throw new AppError("revert_session failed", 500, "INTERNAL_ERROR");

        res.status(200).json({
            success: true,
            sessionId: result.session_id,
            reverted: result.reverted,
        });
    } catch (err: any) {
        if (err?.message?.includes("not found or access denied")) {
            next(new NotFoundError("Session not found"));
        } else {
            next(err);
        }
    }
}

// ─── POST /api/timetable/sessions/extra ──────────────────────────────────────

const addExtraSchema = z
    .object({
        unitId: z.string().uuid(),
        date: dateYMD,
        startTime: timeHHmm,
        endTime: timeHHmm,
        venue: z.string().nullable().optional(),
        note: z.string().max(500).optional(),
    })
    .strict()
    .refine((d) => d.endTime > d.startTime, {
        message: "endTime must be after startTime",
        path: ["endTime"],
    });

export async function addExtraSessionHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const parsed = addExtraSchema.safeParse(req.body);
    if (!parsed.success) {
        next(new ValidationError(parsed.error.issues[0].message));
        return;
    }

    const userId = req.user!.id;
    const d = parsed.data;

    try {
        const result = await withUserAuth(userId, async (tx) => {
            const rows = await tx.execute<{ res: { success: boolean; override_id: string } }>(sql`
                SELECT public.add_extra_session(
                    ${d.unitId}::uuid,
                    ${d.date}::date,
                    ${JSON.stringify({ start_time: d.startTime, end_time: d.endTime, venue: d.venue ?? null, note: d.note ?? null })}::jsonb
                ) AS res
            `);
            return rows[0]?.res;
        });

        if (!result?.success) throw new AppError("add_extra_session failed", 500, "INTERNAL_ERROR");

        res.status(201).json({ success: true, overrideId: result.override_id });
    } catch (err: any) {
        if (err?.message?.includes("not found or access denied")) {
            next(new NotFoundError("Unit not found"));
        } else {
            next(err);
        }
    }
}

// ─── GET /api/timetable/schedule ─────────────────────────────────────────────

const MAX_SCHEDULE_DAYS = 62;

const scheduleQuerySchema = z
    .object({
        from: dateYMD,
        to: dateYMD,
    })
    .refine((d) => d.from <= d.to, { message: "'from' must be ≤ 'to'", path: ["from"] })
    .refine(
        (d) => {
            const diff = (new Date(d.to).getTime() - new Date(d.from).getTime()) / (1000 * 60 * 60 * 24);
            return diff <= MAX_SCHEDULE_DAYS;
        },
        { message: `Date range cannot exceed ${MAX_SCHEDULE_DAYS} days`, path: ["to"] }
    );

export async function getScheduleHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const parsed = scheduleQuerySchema.safeParse(req.query);
    if (!parsed.success) {
        next(new ValidationError(parsed.error.issues[0].message));
        return;
    }

    const userId = req.user!.id;
    const { from, to } = parsed.data;

    try {
        const rows = await withUserAuth(userId, async (tx) => {
            return tx.execute<{
                occurrence_date: string;
                session_id: string | null;
                unit_id: string;
                unit_name: string;
                unit_code: string | null;
                category: string;
                start_time: string;
                end_time: string;
                venue: string | null;
                instructor: string | null;
                is_moved: boolean;
                is_cancelled: boolean;
                is_venue_changed: boolean;
                is_extra: boolean;
                original_day: string | null;
                original_start_time: string | null;
                original_venue: string | null;
                note: string | null;
                user_edited: boolean;
            }>(sql`SELECT * FROM public.get_schedule(${from}::date, ${to}::date)`);
        });

        res.status(200).json(
            rows.map((r) => ({
                occurrenceDate: typeof r.occurrence_date === "string"
                    ? r.occurrence_date.slice(0, 10)
                    : (r.occurrence_date as Date).toISOString().slice(0, 10),
                sessionId: r.session_id,
                unitId: r.unit_id,
                unitName: r.unit_name,
                unitCode: r.unit_code,
                category: r.category,
                startTime: toHHmm(r.start_time),
                endTime: toHHmm(r.end_time),
                venue: r.venue,
                instructor: r.instructor,
                isMoved: r.is_moved,
                isCancelled: r.is_cancelled,
                isVenueChanged: r.is_venue_changed,
                isExtra: r.is_extra,
                originalDay: r.original_day,
                originalStartTime: r.original_start_time ? toHHmm(r.original_start_time) : null,
                originalVenue: r.original_venue,
                note: r.note,
                userEdited: r.user_edited,
            }))
        );
    } catch (err) {
        next(err);
    }
}

