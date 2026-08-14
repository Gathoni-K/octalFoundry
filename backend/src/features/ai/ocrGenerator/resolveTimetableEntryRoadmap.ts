import { db } from "../../../db/client.js";
import { timetableEntries } from "../../../db/schema/ocrGenerator/timetableEntries.js";
import { timetables } from "../../../db/schema/index.js";
import { roadmap } from "../../../db/schema/index.js";
import { createRoadmap } from "../roadmap/createRoadmap.js";
import { AppError } from "../../../middleware/errorHandler.js";
import { eq, and, ilike } from "drizzle-orm";

export async function resolveTimetableEntryRoadmapManually(
    userId: string,
    entryId: string,
    choice: { roadmapId: string } | { createNew: true }
): Promise<void> {
    const [entry] = await db
        .select({ timetableId: timetableEntries.timetableId, unitName: timetableEntries.unitName })
        .from(timetableEntries)
        .where(eq(timetableEntries.id, entryId));

    if (!entry) throw new AppError("Timetable entry not found", 404, "NOT_FOUND");

    const [timetable] = await db
        .select({ userId: timetables.userId })
        .from(timetables)
        .where(eq(timetables.id, entry.timetableId));

    if (!timetable || timetable.userId !== userId) {
        throw new AppError("You do not have access to this timetable entry", 403, "FORBIDDEN");
    }

    if ("createNew" in choice) {
        const newRoadmap = await createRoadmap(userId, entry.unitName);
        await db.update(timetableEntries)
        .set({ roadmapId: newRoadmap, matchStatus: "new_roadmap_created" })
        .where(eq(timetableEntries.id, entryId));
        return;
    }

    const [chosenRoadmap] = await db
        .select({ userId: roadmap.userId })
        .from(roadmap)
        .where(eq(roadmap.id, choice.roadmapId));

    if (!chosenRoadmap || chosenRoadmap.userId !== userId) {
        throw new AppError("Invalid roadmap selection", 400, "INVALID_ROADMAP");
    }

    await db.update(timetableEntries)
    .set({ roadmapId: choice.roadmapId, matchStatus: "student_confirmed" })
    .where(eq(timetableEntries.id, entryId));
}

export async function resolveTimetableEntryRoadmap(
    userId: string,
    entryId: string
): Promise<void> {
    const [entry] = await db
        .select({ timetableId: timetableEntries.timetableId, unitName: timetableEntries.unitName })
        .from(timetableEntries)
        .where(eq(timetableEntries.id, entryId));

    if (!entry) throw new AppError("Timetable entry not found", 404, "NOT_FOUND");

    const [timetable] = await db
        .select({ userId: timetables.userId })
        .from(timetables)
        .where(eq(timetables.id, entry.timetableId));

    if (!timetable || timetable.userId !== userId) {
        throw new AppError("You do not have access to this timetable entry", 403, "FORBIDDEN");
    }

    const [existingRoadmap] = await db
        .select({ id: roadmap.id })
        .from(roadmap)
        .where(and(eq(roadmap.userId, userId), ilike(roadmap.topic, entry.unitName)));

    if (existingRoadmap) {
        await db.update(timetableEntries)
            .set({ roadmapId: existingRoadmap.id, matchStatus: "auto_matched" })
            .where(eq(timetableEntries.id, entryId));
        return;
    }

    const newRoadmap = await createRoadmap(userId, entry.unitName);

    await db.update(timetableEntries)
        .set({ roadmapId: newRoadmap, matchStatus: "new_roadmap_created" })
        .where(eq(timetableEntries.id, entryId));
}