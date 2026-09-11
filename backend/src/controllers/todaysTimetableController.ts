import { Response, NextFunction } from "express";
import { db } from "../db/client.js";
import { timetables, timetableEntries } from "../db/schema/index.js";
import { eq, and } from "drizzle-orm";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";

const DAY_NAMES = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;
type DayName = typeof DAY_NAMES[number];

export async function getTodaysTimetableHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const userId = req.user!.id;
    const today: DayName = DAY_NAMES[new Date().getDay()];

    try {
        const rows = await db
            .select({
                id: timetableEntries.id,
                dayOfWeek: timetableEntries.dayOfWeek,
                startTime: timetableEntries.startTime,
                endTime: timetableEntries.endTime,
                unitName: timetableEntries.unitName,
                location: timetableEntries.location,
                instructor: timetableEntries.instructor,
                moduleType: timetableEntries.moduleType,
            })
            .from(timetableEntries)
            .innerJoin(timetables, eq(timetableEntries.timetableId, timetables.id))
            .where(
                and(
                    eq(timetables.userId, userId),
                    eq(timetables.status, "active"),
                    eq(timetableEntries.dayOfWeek, today),
                    eq(timetableEntries.confirmed, true)
                )
            )
            .orderBy(timetableEntries.startTime);

        res.status(200).json({ day: today, entries: rows });
    } catch (err) {
        next(err);
    }
}
