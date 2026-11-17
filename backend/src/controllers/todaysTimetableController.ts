import { Response, NextFunction } from "express";
import { sql } from "drizzle-orm";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";
import { withUserAuth } from "../db/withUserAuth.js";
import { toHHmm } from "../lib/timeHelpers.js";

const DAY_NAMES = ["sunday", "monday", "tuesday", "wednesday", "thursday", "friday", "saturday"] as const;
type DayName = typeof DAY_NAMES[number];

export async function getTodaysTimetableHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const userId = req.user!.id;

    // Default to Nairobi (UTC+3) date if not explicitly supplied
    const targetDate = typeof req.query.date === "string" && /^\d{4}-\d{2}-\d{2}$/.test(req.query.date)
        ? req.query.date
        : new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Nairobi" }).format(new Date());

    // Derive weekday using UTC to avoid timezone shift on YYYY-MM-DD
    const dayIndex = new Date(`${targetDate}T00:00:00Z`).getUTCDay();
    const today: DayName = DAY_NAMES[dayIndex];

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
            }>(sql`SELECT * FROM public.get_schedule(${targetDate}::date, ${targetDate}::date) ORDER BY start_time ASC`);
        });

        res.status(200).json({
            day: today,
            date: targetDate,
            entries: rows.map((r) => ({
                id: r.session_id,
                unitId: r.unit_id,
                unitName: r.unit_name,
                unitCode: r.unit_code,
                dayOfWeek: today,
                startTime: toHHmm(r.start_time),
                endTime: toHHmm(r.end_time),
                location: r.venue,
                instructor: r.instructor,
                moduleType: r.category,
                isMoved: r.is_moved,
                isCancelled: r.is_cancelled,
                isVenueChanged: r.is_venue_changed,
                isExtra: r.is_extra,
                originalDay: r.original_day,
                originalStartTime: r.original_start_time ? toHHmm(r.original_start_time) : null,
                originalVenue: r.original_venue,
                note: r.note,
                userEdited: r.user_edited,
            })),
        });
    } catch (err) {
        next(err);
    }
}
