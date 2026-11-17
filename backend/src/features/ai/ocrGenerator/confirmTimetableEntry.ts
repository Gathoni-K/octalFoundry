import { sql, eq, and } from "drizzle-orm";
import { db } from "../../../db/client.js";
import { withUserAuth } from "../../../db/withUserAuth.js";
import { timetableSessions, timetableEntries, timetables } from "../../../db/schema/index.js";
import { AppError } from "../../../middleware/errorHandler.js";
import { resolveTimetableEntryRoadmap } from "../ocrGenerator/resolveTimetableEntryRoadmap.js";

export interface ConfirmEntryInput {
    dayOfWeek?: "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";
    startTime?: string;
    endTime?: string;
    unitName?: string;
    location?: string | null;
    instructor?: string | null;
    category?: "lecture" | "tutorial" | "lab" | "seminar" | "other";
}

/**
 * Confirms a timetable session by id (session id or legacy entry id).
 *
 * Transaction boundary:
 *   - apply_session_change (if corrections provided)
 *   - confirm_sessions
 *   Both run inside a single withUserAuth transaction.
 *
 * After the transaction commits:
 *   1. Legacy timetable_entries sync (awaited, best-effort, failure caught & logged)
 *   2. Roadmap resolution (awaited sequentially after legacy sync so it sees
 *      any corrected unitName, best-effort, failure caught & logged)
 *
 * No try/catch inside the transaction. Any error from apply_session_change or
 * confirm_sessions rolls the whole transaction back and surfaces to the caller.
 */
export async function confirmTimetableEntry(
    userId: string,
    id: string,
    corrections?: ConfirmEntryInput
): Promise<void> {
    // ── Phase 1: Transaction ─────────────────────────────────────────────────
    // Resolve session, apply edits, confirm. All-or-nothing.
    const { sessionId, legacyEntryId } = await withUserAuth(userId, async (tx) => {
        // 1a. Resolve by session id OR legacy entry id.
        const [session] = await tx
            .select({
                id: timetableSessions.id,
                legacyEntryId: timetableSessions.legacyEntryId,
            })
            .from(timetableSessions)
            .where(
                sql`(${timetableSessions.id} = ${id}::uuid OR ${timetableSessions.legacyEntryId} = ${id}::uuid)
                    AND ${timetableSessions.userId} = ${userId}::uuid`
            );

        if (!session) {
            throw new AppError("Timetable session not found", 404, "NOT_FOUND");
        }

        // 1b. Apply edits if any (sets review_status = 'edited', user_edited = true).
        if (corrections && Object.keys(corrections).length > 0) {
            const changes: Record<string, unknown> = {};
            if (corrections.unitName)               changes.unit_name   = corrections.unitName;
            if (corrections.dayOfWeek)              changes.day_of_week = corrections.dayOfWeek;
            if (corrections.startTime)              changes.start_time  = corrections.startTime;
            if (corrections.endTime)                changes.end_time    = corrections.endTime;
            if (corrections.location !== undefined) changes.venue       = corrections.location;
            if (corrections.instructor !== undefined) changes.instructor = corrections.instructor;
            if (corrections.category)               changes.category    = corrections.category;

            // apply_session_change sets user_edited = true for 'all_future' scope.
            await tx.execute(sql`
                SELECT public.apply_session_change(
                    ${session.id}::uuid,
                    'all_future',
                    ${JSON.stringify(changes)}::jsonb,
                    NULL::date
                )
            `);
        }

        // 1c. Confirm: sets review_status = 'confirmed'. Does NOT touch user_edited.
        await tx.execute(sql`SELECT public.confirm_sessions(ARRAY[${session.id}::uuid])`);

        return { sessionId: session.id, legacyEntryId: session.legacyEntryId };
    });

    // ── Phase 2: Legacy sync (after commit, best-effort) ────────────────────
    // Runs outside withUserAuth — uses the direct db client with user ownership check.
    // If legacy_entry_id is null (manual session), skip entirely.
    if (legacyEntryId) {
        try {
            const legacyUpdates: Record<string, unknown> = { confirmed: true };
            if (corrections?.dayOfWeek)                legacyUpdates.dayOfWeek  = corrections.dayOfWeek;
            if (corrections?.startTime)                legacyUpdates.startTime  = corrections.startTime;
            if (corrections?.endTime)                  legacyUpdates.endTime    = corrections.endTime;
            if (corrections?.unitName)                 legacyUpdates.unitName   = corrections.unitName;
            if (corrections?.location !== undefined)   legacyUpdates.location   = corrections.location;
            if (corrections?.instructor !== undefined) legacyUpdates.instructor = corrections.instructor;
            if (corrections?.category)                 legacyUpdates.moduleType = corrections.category;

            await db
                .update(timetableEntries)
                .set(legacyUpdates as any)
                .where(
                    and(
                        eq(timetableEntries.id, legacyEntryId),
                        sql`EXISTS (
                            SELECT 1 FROM ${timetables}
                            WHERE ${timetables.id} = ${timetableEntries.timetableId}
                              AND ${timetables.userId} = ${userId}::uuid
                        )`
                    )
                );
        } catch (err: unknown) {
            console.error(
                `[LegacySync] Failed updating legacy entry ${legacyEntryId} for session ${sessionId}:`,
                err
            );
        }
    } else {
        console.info(
            `[LegacySync] Skipping for session ${sessionId}: no legacy_entry_id (manual session).`
        );
    }

    // ── Phase 3: Roadmap resolution (after commit, best-effort) ─────────────
    // Awaited sequentially after legacy sync so roadmap resolution sees the
    // updated unit name on the legacy row.
    if (legacyEntryId) {
        try {
            await resolveTimetableEntryRoadmap(userId, legacyEntryId);
        } catch (err: unknown) {
            console.error(`[RoadmapResolution] Failed for legacy entry ${legacyEntryId}:`, err);
        }
    } else {
        console.info(
            `[RoadmapResolution] Skipping for manual session ${sessionId}: no legacy_entry_id.`
        );
    }
}
