import { describe, it, expect, vi, beforeEach } from "vitest";
import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../../middleware/authMiddleware.js";

const { mockExecute } = vi.hoisted(() => ({
    mockExecute: vi.fn(),
}));

vi.mock("../../../db/withUserAuth.js", () => ({
    withUserAuth: vi.fn(async (_userId: string, cb: (tx: any) => any) => {
        return cb({ execute: mockExecute });
    }),
}));

import { getTodaysTimetableHandler } from "../../../controllers/todaysTimetableController.js";

function mockRes() {
    return {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
    } as unknown as Response;
}

describe("getTodaysTimetableHandler", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("returns schedule for specified date including userEdited flag", async () => {
        mockExecute.mockResolvedValueOnce([
            {
                occurrence_date: "2026-11-18",
                session_id: "sess-1",
                unit_id: "unit-1",
                unit_name: "Algorithms",
                unit_code: "CS201",
                category: "lecture",
                start_time: "08:00:00",
                end_time: "10:00:00",
                venue: "Hall A",
                instructor: "Prof. Ada",
                is_moved: false,
                is_cancelled: false,
                is_venue_changed: false,
                is_extra: false,
                original_day: null,
                original_start_time: null,
                original_venue: null,
                note: null,
                user_edited: true,
            },
        ]);

        const req = {
            query: { date: "2026-11-18" },
            user: { id: "user-123" },
        } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await getTodaysTimetableHandler(req, res, next);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(
            expect.objectContaining({
                date: "2026-11-18",
                day: "wednesday",
                entries: [
                    expect.objectContaining({
                        id: "sess-1",
                        unitName: "Algorithms",
                        startTime: "08:00",
                        endTime: "10:00",
                        userEdited: true,
                        isCancelled: false,
                    }),
                ],
            })
        );
    });

    it("forwards errors to next", async () => {
        const err = new Error("DB error");
        mockExecute.mockRejectedValueOnce(err);

        const req = {
            query: { date: "2026-11-18" },
            user: { id: "user-123" },
        } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await getTodaysTimetableHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(err);
    });
});

