import { Response, NextFunction, Request } from "express";
import { getCurrentCalendarMode } from "../features/calendar/getCurrentCalendarMode.js";

export async function getCalendarModeHandler(_req: Request, res: Response, next: NextFunction): Promise<void> {
    try {
        const mode = await getCurrentCalendarMode();
        res.status(200).json({ mode });
    } catch (err) {
        next(err);
    }
}