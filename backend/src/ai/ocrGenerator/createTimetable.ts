import { db } from "../../db/client.js";
import { timetables } from "../../db/schema/index.js";
import { timetableEntries } from "../../db/schema/index.js";
import { extractTimetable } from "./extractTimetable.js";
import { AppError } from "../../middlewares/errorHandler.js";
import { eq } from "drizzle-orm";

export interface CreateTimetableResult {
    timetableId: string;
    entries: {
        id: string;
        confidence: string;
        confirmed: boolean;
    }[];
}

export async function createTimetable(userId: string, sourceImageUrl: string): Promise<CreateTimetableResult> {
    const [timetableRow] = await db.insert(timetables)
    .values({ userId, sourceImageUrl, status: "processing" })
    .returning();

    try {
        const generated = await extractTimetable(sourceImageUrl);

        const insertedEntries = await db.insert(timetableEntries)
        .values(
            generated.entries.map((e) => ({
            timetableId: timetableRow.id,
            dayOfWeek: e.dayOfWeek,
            startTime: e.startTime,
            endTime: e.endTime,
            unitName: e.unitName,
            location: e.location,
            confidence: e.confidence,
            confirmed: e.confidence === "high", // only high confidence skips review
            }))
        )
        .returning();

    await db.update(timetables)
        .set({ status: "active", updatedAt: new Date() })
        .where(eq(timetables.id, timetableRow.id));

    return {
        timetableId: timetableRow.id,
        entries: insertedEntries.map((e) => ({ id: e.id, confidence: e.confidence, confirmed: e.confirmed })),
        };
    } catch (err) {
        await db.update(timetables)
        .set({ status: "failed", updatedAt: new Date() })
        .where(eq(timetables.id, timetableRow.id))
        .catch((updateErr) => console.error(`Also failed to mark timetable ${timetableRow.id} as failed:`, updateErr));

    if (err instanceof AppError) throw err;
    throw new AppError("Failed to process timetable", 500, "TIMETABLE_PROCESSING_ERROR");
    }
}