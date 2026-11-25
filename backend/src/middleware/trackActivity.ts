import { NextFunction, Response } from "express";
import { db } from "../db/client.js";
import { userActivityLogs } from "../db/schema/userActivity.js";
import { AuthenticatedRequest } from "./authMiddleware.js";

/**
 * Lightweight, non-blocking Express middleware that records user activity
 * in `user_activity_logs` for DAU/MAU analytics.
 */
export function trackActivity(action: string) {
    return (req: AuthenticatedRequest, _res: Response, next: NextFunction): void => {
        const userId = req.user?.id;
        if (userId) {
            void db
                .insert(userActivityLogs)
                .values({ userId, action })
                .catch((err) => {
                    console.warn(`[Activity Tracker] Failed to record "${action}" for user ${userId}:`, err);
                });
        }
        next();
    };
}

