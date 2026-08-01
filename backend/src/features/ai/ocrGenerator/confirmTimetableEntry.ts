import { db } from "../../../db/client.js";
import { timetableEntries } from "../../../db/schema/index.js";
import { timetables } from "../../../db/schema/index.js";
import { AppError } from "../../../middlewares/errorHandler.js";
import { eq } from "drizzle-orm";

export interface ConfirmEntryInput {
    dayOfWeek?: "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday";
    startTime?: string;
    endTime?: string;
    unitName?: string;
    location?: string | null;
    instructor?: string | null;
    moduleType?: "lecture" | "lab" | "seminar" | "other";
}

export async function confirmTimetableEntry(
    userId: string,
    entryId: string,
    corrections?: ConfirmEntryInput
): Promise<void> {
    const [entry] = await db
        .select({ timetableId: timetableEntries.timetableId })
        .from(timetableEntries)
        .where(eq(timetableEntries.id, entryId));

    if (!entry) {
        throw new AppError("Timetable entry not found", 404, "NOT_FOUND");
    }

    const [timetable] = await db
        .select({ userId: timetables.userId })
        .from(timetables)
        .where(eq(timetables.id, entry.timetableId));

    if (!timetable || timetable.userId !== userId) {
        throw new AppError("You do not have access to this timetable entry", 403, "FORBIDDEN");
    }

    await db.update(timetableEntries)
    .set({ ...corrections, confirmed: true })
    .where(eq(timetableEntries.id, entryId));
}