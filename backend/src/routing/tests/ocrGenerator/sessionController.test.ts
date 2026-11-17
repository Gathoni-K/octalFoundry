/**
 * Unit tests for all 7 session endpoints in sessionController.ts.
 *
 * withUserAuth is mocked to run its callback synchronously with a fake tx object.
 * No real database connection is required.
 */

import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../../middleware/authMiddleware.js";

// ─── Mock withUserAuth ───────────────────────────────────────────────────────
// The mock immediately calls the callback with a fake transaction object whose
// methods are set per-test. The module factory runs once; individual mocks
// configure fakeExecute / fakeInsert / etc. before each test.

let fakeExecute: Mock = vi.fn();
let fakeInsert: Mock = vi.fn();
let fakeUpdate: Mock = vi.fn();
let fakeSelect: Mock = vi.fn();

vi.mock("../../../db/withUserAuth.js", () => ({
    withUserAuth: vi.fn(async (_userId: string, cb: (tx: any) => any) => {
        const tx = {
            execute: fakeExecute,
            insert: fakeInsert,
            update: fakeUpdate,
            select: fakeSelect,
        };
        return cb(tx);
    }),
}));

vi.mock("../../../db/schema/index.js", () => ({
    timetableSessions: { id: "id", userId: "userId", isActive: "isActive", updatedAt: "updatedAt" },
    units: { id: "id", userId: "userId", name: "name" },
}));

// ─── Helpers ─────────────────────────────────────────────────────────────────

function mockReq(overrides: Partial<AuthenticatedRequest> = {}): AuthenticatedRequest {
    return {
        user: { id: "user-uuid-1234", email: "u@test.com", role: "student" },
        params: {},
        body: {},
        query: {},
        ...overrides,
    } as unknown as AuthenticatedRequest;
}

function mockRes(): Response {
    const res = {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
        send: vi.fn().mockReturnThis(),
    };
    return res as unknown as Response;
}

const VALID_SESSION_ID = "123e4567-e89b-12d3-a456-426614174000";
const VALID_UNIT_ID    = "223e4567-e89b-12d3-a456-426614174001";
const VALID_DATE       = "2026-11-20";

// ─── Import handlers (after mocks registered) ────────────────────────────────

const {
    createSessionHandler,
    deleteSessionHandler,
    patchSessionHandler,
    cancelSessionHandler,
    revertSessionHandler,
    addExtraSessionHandler,
    getScheduleHandler,
} = await import("../../../controllers/sessionController.js");

// ─── 1. POST /api/timetable/sessions ─────────────────────────────────────────

describe("createSessionHandler", () => {
    beforeEach(() => {
        fakeExecute = vi.fn().mockResolvedValue([]);
        fakeSelect = vi.fn().mockReturnValue({
            from: vi.fn().mockReturnValue({
                where: vi.fn().mockResolvedValue([{ id: VALID_UNIT_ID }]),
            }),
        });
        fakeInsert = vi.fn().mockReturnValue({
            values: vi.fn().mockReturnValue({
                returning: vi.fn().mockResolvedValue([{
                    id: VALID_SESSION_ID,
                    dayOfWeek: "monday",
                    startTime: "09:00:00",
                    endTime: "11:00:00",
                    venue: null,
                    category: "lecture",
                    source: "manual",
                    reviewStatus: "confirmed",
                }]),
                onConflictDoNothing: vi.fn().mockResolvedValue([]),
            }),
        });
    });

    it("returns 201 with new session on valid input", async () => {
        const req = mockReq({
            body: {
                unitName: "Distributed Systems",
                dayOfWeek: "monday",
                startTime: "09:00",
                endTime: "11:00",
                category: "lecture",
            },
        });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await createSessionHandler(req, res, next);

        expect(next).not.toHaveBeenCalled();
        expect(res.status).toHaveBeenCalledWith(201);
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({
            id: VALID_SESSION_ID,
            unitName: "Distributed Systems",
            dayOfWeek: "monday",
            startTime: "09:00",
            endTime: "11:00",
            reviewStatus: "confirmed",
        }));
    });

    it("rejects when endTime <= startTime", async () => {
        const req = mockReq({
            body: { unitName: "X", dayOfWeek: "monday", startTime: "11:00", endTime: "09:00" },
        });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await createSessionHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
        expect(res.status).not.toHaveBeenCalled();
    });

    it("rejects an invalid category value", async () => {
        const req = mockReq({
            body: { unitName: "X", dayOfWeek: "monday", startTime: "09:00", endTime: "11:00", category: "INVALID" },
        });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await createSessionHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    });

    it("rejects extra fields (strict schema)", async () => {
        const req = mockReq({
            body: { unitName: "X", dayOfWeek: "monday", startTime: "09:00", endTime: "11:00", notAField: true },
        });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await createSessionHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    });
});

// ─── 2. DELETE /api/timetable/sessions/:id ───────────────────────────────────

describe("deleteSessionHandler", () => {
    it("returns 204 when session exists and belongs to user", async () => {
        fakeUpdate = vi.fn().mockReturnValue({
            set: vi.fn().mockReturnValue({
                where: vi.fn().mockReturnValue({
                    returning: vi.fn().mockResolvedValue([{ id: VALID_SESSION_ID }]),
                }),
            }),
        });

        const req = mockReq({ params: { id: VALID_SESSION_ID } });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await deleteSessionHandler(req, res, next);

        expect(res.status).toHaveBeenCalledWith(204);
        expect(next).not.toHaveBeenCalled();
    });

    it("returns 404 when session not found or belongs to another user", async () => {
        fakeUpdate = vi.fn().mockReturnValue({
            set: vi.fn().mockReturnValue({
                where: vi.fn().mockReturnValue({
                    returning: vi.fn().mockResolvedValue([]),
                }),
            }),
        });

        const req = mockReq({ params: { id: VALID_SESSION_ID } });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await deleteSessionHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "NOT_FOUND" }));
    });

    it("rejects an invalid UUID param", async () => {
        const req = mockReq({ params: { id: "not-a-uuid" } });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await deleteSessionHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    });
});

// ─── 3. PATCH /api/timetable/sessions/:id ────────────────────────────────────

describe("patchSessionHandler", () => {
    beforeEach(() => {
        fakeExecute = vi.fn().mockResolvedValue([{
            res: { success: true, scope: "all_future", occurrence_date: undefined },
        }]);
    });

    it("calls apply_session_change and returns 200 for all_future", async () => {
        const req = mockReq({
            params: { id: VALID_SESSION_ID },
            body: { scope: "all_future", changes: { venue: "Lab 3" } },
        });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await patchSessionHandler(req, res, next);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ success: true, scope: "all_future" }));
    });

    it("requires weekOf when scope is this_week", async () => {
        const req = mockReq({
            params: { id: VALID_SESSION_ID },
            body: { scope: "this_week", changes: { venue: "Lab 3" } },
        });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await patchSessionHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    });

    it("accepts this_week with valid weekOf", async () => {
        fakeExecute = vi.fn().mockResolvedValue([{
            res: { success: true, scope: "this_week", occurrence_date: "2026-11-18" },
        }]);

        const req = mockReq({
            params: { id: VALID_SESSION_ID },
            body: { scope: "this_week", weekOf: VALID_DATE, changes: { venue: "Lab 3" } },
        });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await patchSessionHandler(req, res, next);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(expect.objectContaining({ occurrenceDate: "2026-11-18" }));
    });

    it("rejects an invalid UUID param", async () => {
        const req = mockReq({
            params: { id: "bad-id" },
            body: { scope: "all_future", changes: {} },
        });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await patchSessionHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    });

    it("rejects an unknown scope value", async () => {
        const req = mockReq({
            params: { id: VALID_SESSION_ID },
            body: { scope: "forever", changes: {} },
        });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await patchSessionHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    });
});

// ─── 4. POST /api/timetable/sessions/:id/cancel ──────────────────────────────

describe("cancelSessionHandler", () => {
    beforeEach(() => {
        fakeExecute = vi.fn().mockResolvedValue([{
            res: { success: true, session_id: VALID_SESSION_ID, cancelled_date: VALID_DATE },
        }]);
    });

    it("returns 200 with the cancelled date on success", async () => {
        const req = mockReq({
            params: { id: VALID_SESSION_ID },
            body: { date: VALID_DATE },
        });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await cancelSessionHandler(req, res, next);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
            success: true,
            sessionId: VALID_SESSION_ID,
            cancelledDate: VALID_DATE,
        });
    });

    it("rejects a malformed date", async () => {
        const req = mockReq({
            params: { id: VALID_SESSION_ID },
            body: { date: "20-11-2026" },
        });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await cancelSessionHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    });

    it("rejects a note longer than 500 characters", async () => {
        const req = mockReq({
            params: { id: VALID_SESSION_ID },
            body: { date: VALID_DATE, note: "x".repeat(501) },
        });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await cancelSessionHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    });
});

// ─── 5. POST /api/timetable/sessions/:id/revert ──────────────────────────────

describe("revertSessionHandler", () => {
    it("returns 200 with reverted:true on success", async () => {
        fakeExecute = vi.fn().mockResolvedValue([{
            res: { success: true, session_id: VALID_SESSION_ID, reverted: true },
        }]);

        const req = mockReq({ params: { id: VALID_SESSION_ID } });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await revertSessionHandler(req, res, next);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
            success: true,
            sessionId: VALID_SESSION_ID,
            reverted: true,
        });
    });

    it("rejects an invalid UUID param", async () => {
        const req = mockReq({ params: { id: "bad" } });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await revertSessionHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    });
});

// ─── 6. POST /api/timetable/sessions/extra ───────────────────────────────────

describe("addExtraSessionHandler", () => {
    beforeEach(() => {
        fakeExecute = vi.fn().mockResolvedValue([{
            res: { success: true, override_id: "override-uuid-999" },
        }]);
    });

    it("returns 201 with overrideId on success", async () => {
        const req = mockReq({
            body: {
                unitId: VALID_UNIT_ID,
                date: VALID_DATE,
                startTime: "14:00",
                endTime: "16:00",
                venue: "LT 5",
            },
        });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await addExtraSessionHandler(req, res, next);

        expect(res.status).toHaveBeenCalledWith(201);
        expect(res.json).toHaveBeenCalledWith({ success: true, overrideId: "override-uuid-999" });
    });

    it("rejects when endTime <= startTime", async () => {
        const req = mockReq({
            body: { unitId: VALID_UNIT_ID, date: VALID_DATE, startTime: "16:00", endTime: "14:00" },
        });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await addExtraSessionHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    });

    it("rejects an invalid unit UUID", async () => {
        const req = mockReq({
            body: { unitId: "not-uuid", date: VALID_DATE, startTime: "14:00", endTime: "16:00" },
        });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await addExtraSessionHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    });
});

// ─── 7. GET /api/timetable/schedule ──────────────────────────────────────────

describe("getScheduleHandler", () => {
    const sampleRow = {
        occurrence_date: "2026-11-18",
        session_id: VALID_SESSION_ID,
        unit_id: VALID_UNIT_ID,
        unit_name: "Distributed Systems",
        unit_code: null,
        category: "lecture",
        start_time: "09:00:00",
        end_time: "11:00:00",
        venue: "LT 2",
        instructor: "Dr. Grace",
        is_moved: false,
        is_cancelled: false,
        is_venue_changed: false,
        is_extra: false,
        original_day: null,
        original_start_time: null,
        original_venue: null,
        note: null,
        user_edited: false,
    };

    beforeEach(() => {
        fakeExecute = vi.fn().mockResolvedValue([sampleRow]);
    });

    it("returns 200 with camelCase schedule rows", async () => {
        const req = mockReq({ query: { from: "2026-11-18", to: "2026-11-24" } });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await getScheduleHandler(req, res, next);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith([
            expect.objectContaining({
                occurrenceDate: "2026-11-18",
                sessionId: VALID_SESSION_ID,
                startTime: "09:00",
                endTime: "11:00",
                isCancelled: false,
                userEdited: false,
            }),
        ]);
    });

    it("rejects when from > to", async () => {
        const req = mockReq({ query: { from: "2026-11-30", to: "2026-11-18" } });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await getScheduleHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    });

    it("rejects when range exceeds 62 days", async () => {
        const req = mockReq({ query: { from: "2026-11-01", to: "2027-01-20" } });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await getScheduleHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    });

    it("rejects a malformed date", async () => {
        const req = mockReq({ query: { from: "Nov-18-2026", to: "2026-11-24" } });
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await getScheduleHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    });
});

