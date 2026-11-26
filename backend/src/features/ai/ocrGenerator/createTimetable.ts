import { db } from "../../../db/client.js";
import { timetables, timetableEntries, units, timetableSessions } from "../../../db/schema/index.js";
import { extractTimetable } from "./extractTimetable.js";
import { supabaseAdmin } from "../../../lib/supabaseAdmin.js";
import { AppError } from "../../../middleware/errorHandler.js";
import { eq, and, ne } from "drizzle-orm";
import type { InferInsertModel } from "drizzle-orm";
import { resolveTimetableEntryRoadmap } from "../ocrGenerator/resolveTimetableEntryRoadmap.js";
import { normalizeSessionTimes } from "../../../lib/timeHelpers.js";

const SIGNED_URL_EXPIRY_SECONDS = 60 * 5;

export interface CreateTimetableResult {
    timetableId: string;
    entries: {
        id: string;
        dayOfWeek: string;
        startTime: string;
        endTime: string;
        unitName: string;
        location: string | null;
        instructor: string | null;
        moduleType: "lecture" | "tutorial" | "lab" | "seminar" | "other";
        certainty: string;
        confirmed: boolean;
    }[];
}

export async function createTimetable(
    userId: string,
    sourceImagePath: string,
    academicTerm?: string
): Promise<CreateTimetableResult> {
    const [timetableRow] = await db.insert(timetables)
        .values({
            userId,
            sourceImagePath,
            status: "processing",
            academicTerm: academicTerm ?? null,
        })
        .returning();

    try {
        const { data: signedUrlData, error: signedUrlError } = await supabaseAdmin.storage
            .from("timetable-images")
            .createSignedUrl(sourceImagePath, SIGNED_URL_EXPIRY_SECONDS);

        if (signedUrlError || !signedUrlData) {
            throw new AppError("Failed to access uploaded image", 500, "STORAGE_ERROR");
        }

        const generated = await extractTimetable(signedUrlData.signedUrl, userId);

        // Filter out placeholder junk the small model sometimes invents
        const validEntries = generated.entries.filter(
            (e) =>
                e.unitName &&
                e.unitName !== "Unknown Unit" &&
                e.startTime !== "00:00" &&
                e.endTime !== "00:00"
        );

        if (validEntries.length === 0) {
            throw new AppError(
                "AI could not read any real classes from this image. Please try a clearer photo.",
                422,
                "EMPTY_EXTRACTION"
            );
        }

        type NewTimetableEntry = InferInsertModel<typeof timetableEntries>;

        const insertedEntries = await db.transaction(async (tx) => {
            // 0. Clean Slate: remove previous timetables, sessions, and units for this user
            await tx.delete(timetableSessions).where(eq(timetableSessions.userId, userId));
            await tx.delete(units).where(eq(units.userId, userId));
            await tx.delete(timetables).where(
                and(eq(timetables.userId, userId), ne(timetables.id, timetableRow.id))
            );

            // 1. Insert into timetableEntries (legacy table preserved for rollback)
            const entries = await tx.insert(timetableEntries)
                .values(
                    validEntries.map((e): Omit<NewTimetableEntry, "id" | "createdAt"> => ({
                        timetableId: timetableRow.id,
                        dayOfWeek: e.dayOfWeek,
                        startTime: e.startTime,
                        endTime: e.endTime,
                        unitName: e.unitName,
                        location: e.location ?? null,
                        instructor: e.instructor ?? null,
                        moduleType: e.moduleType,
                        certainty: e.certainty,
                        confirmed: e.certainty === "high",
                    }))
                )
                .returning();

            // 2. Insert or upsert units and timetableSessions inside a savepoint so any error in
            // the new tables NEVER breaks or aborts the timetable_entries insert or timetable creation.
            try {
                const writeSessions = async (sessionTx: typeof tx) => {
                    const normalizedUnitNames = Array.from(
                        new Set(validEntries.map((e) => e.unitName.trim().replace(/\s+/g, " ")))
                    );

                    for (const unitName of normalizedUnitNames) {
                        await sessionTx.insert(units)
                            .values({
                                userId,
                                name: unitName,
                                timetableId: timetableRow.id,
                                academicTerm: academicTerm ?? null,
                            })
                            .onConflictDoUpdate({
                                target: [units.userId, units.name],
                                set: {
                                    timetableId: timetableRow.id,
                                    academicTerm: academicTerm ?? null,
                                    updatedAt: new Date(),
                                },
                            });
                    }

                    const userUnits = await sessionTx.select({ id: units.id, name: units.name })
                        .from(units)
                        .where(eq(units.userId, userId));
                    const unitMap = new Map(userUnits.map((u) => [u.name.toLowerCase(), u.id]));

                    // 3. Insert into timetableSessions (source of truth)
                    const sessionRows = [];
                    for (let index = 0; index < validEntries.length; index++) {
                        const e = validEntries[index];
                        const legacyId = entries[index]?.id;
                        const normName = e.unitName.trim().replace(/\s+/g, " ").toLowerCase();
                        const unitId = unitMap.get(normName);
                        if (!unitId) {
                            console.warn(
                                `[SessionsRowSkipped] Legacy entry ${legacyId}: Unit ID could not be resolved for unit name "${e.unitName}".`
                            );
                            continue;
                        }

                        const { startTime: resolvedStart, endTime: resolvedEnd, wasAdjusted } =
                            normalizeSessionTimes(e.startTime, e.endTime);

                        // Validate end > start after normalisation
                        if (resolvedEnd <= resolvedStart) {
                            console.warn(
                                `[SessionsRowSkipped] Legacy entry ${legacyId}: Invalid time range (${resolvedStart} >= ${resolvedEnd}) after normalisation.`
                            );
                            continue;
                        }

                        const reviewStatus = wasAdjusted
                            ? ("needs_review" as const)
                            : e.certainty === "high"
                            ? ("confirmed" as const)
                            : ("needs_review" as const);

                        sessionRows.push({
                            unitId,
                            userId,
                            timetableId: timetableRow.id,
                            legacyEntryId: legacyId,
                            dayOfWeek: e.dayOfWeek,
                            startTime: resolvedStart,
                            endTime: resolvedEnd,
                            venue: e.location ?? null,
                            instructor: e.instructor ?? null,
                            category: e.moduleType,
                            fieldConfidence: { row_level: e.certainty },
                            reviewStatus,
                            source: "ai" as const,
                            originalValues: {
                                day_of_week: e.dayOfWeek,
                                start_time: e.startTime,
                                end_time: e.endTime,
                                venue: e.location ?? null,
                                instructor: e.instructor ?? null,
                                unit_name: e.unitName,
                                module_type: e.moduleType,
                            },
                            isActive: true,
                        });
                    }

                    if (sessionRows.length > 0) {
                        await sessionTx.insert(timetableSessions).values(sessionRows);
                    }
                };

                if (typeof tx.transaction === "function") {
                    await tx.transaction(writeSessions);
                } else {
                    await writeSessions(tx);
                }
            } catch (schemaErr: any) {
                console.warn(
                    `[SessionsWriteFailed] Timetable ${timetableRow.id} for user ${userId}: writing to units/timetable_sessions failed:`,
                    schemaErr?.message || schemaErr
                );
            }

            return entries;
        });

        await db.update(timetables)
            .set({ status: "active", updatedAt: new Date() })
            .where(eq(timetables.id, timetableRow.id));

        // Execute roadmap resolutions in the background so the HTTP response is
        // returned immediately. We don't await this — errors are logged but do not
        // affect the upload result returned to the user.
        // TODO: Eventually move this to a persistent queue (e.g. pg-boss or BullMQ).
        const autoConfirmedEntries = insertedEntries.filter((e) => e.confirmed);
        setImmediate(async () => {
            for (const e of autoConfirmedEntries) {
                try {
                    await resolveTimetableEntryRoadmap(userId, e.id);
                    // 200ms breathing room between requests to reduce rate-limit pressure
                    await new Promise((resolve) => setTimeout(resolve, 200));
                } catch (err) {
                    console.error(`Roadmap resolution failed for entry ${e.id}:`, err);
                }
            }
        });

        return {
            timetableId: timetableRow.id,
            entries: insertedEntries.map((e) => ({
                id: e.id,
                dayOfWeek: e.dayOfWeek,
                startTime: e.startTime,
                endTime: e.endTime,
                unitName: e.unitName,
                location: e.location,
                instructor: e.instructor,
                moduleType: e.moduleType,
                certainty: e.certainty,
                confirmed: e.confirmed,
            })),
        };
    } catch (err) {
        console.error("CREATE TIMETABLE RAW ERROR:", err);

        await db.update(timetables)
            .set({ status: "failed", updatedAt: new Date() })
            .where(eq(timetables.id, timetableRow.id))
            .catch((updateErr) => console.error(`Also failed to mark timetable ${timetableRow.id} as failed:`, updateErr));

        if (err instanceof AppError) throw err;
        throw new AppError("Failed to process timetable", 500, "TIMETABLE_PROCESSING_ERROR");
    }
}