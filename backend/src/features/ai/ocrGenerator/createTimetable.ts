import { db } from "../../../db/client.js";
import { timetables } from "../../../db/schema/index.js";
import { timetableEntries } from "../../../db/schema/index.js";
import { extractTimetable } from "./extractTimetable.js";
import { supabaseAdmin } from "../../../lib/supabaseAdmin.js";
import { AppError } from "../../../middleware/errorHandler.js";
import { eq } from "drizzle-orm";
import type { InferInsertModel } from "drizzle-orm";
import { resolveTimetableEntryRoadmap } from "../ocrGenerator/resolveTimetableEntryRoadmap.js";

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
        moduleType: "lecture" | "lab" | "seminar" | "other";
        certainty: string;
        confirmed: boolean;
    }[];
}

export async function createTimetable(userId: string, sourceImagePath: string): Promise<CreateTimetableResult> {
    const [timetableRow] = await db.insert(timetables)
        .values({ userId, sourceImagePath, status: "processing" })
        .returning();

    try {
        const { data: signedUrlData, error: signedUrlError } = await supabaseAdmin.storage
            .from("timetable-images")
            .createSignedUrl(sourceImagePath, SIGNED_URL_EXPIRY_SECONDS);

        if (signedUrlError || !signedUrlData) {
            throw new AppError("Failed to access uploaded image", 500, "STORAGE_ERROR");
        }

        const generated = await extractTimetable(signedUrlData.signedUrl);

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

        const insertedEntries = await db.insert(timetableEntries)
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