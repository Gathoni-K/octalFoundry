import { describe, expect, it, vi, beforeEach } from "vitest";
import type { NextFunction, Response } from "express";
import type { AuthenticatedRequest } from "../../middleware/authMiddleware.js";
import { NotFoundError } from "../../lib/errors.js";
import { getMe, getMyCalendarMode, updateMyCalendarMode } from "../../controllers/users.controller.js";
import * as userService from "../../services/user.services.js";
import { getCurrentCalendarMode } from "../../features/calendar/getCurrentCalendarMode.js";

vi.mock("../../services/user.services.js", () => ({
    getUserById: vi.fn(),
    createUser: vi.fn(),
    updateUser: vi.fn(),
}));

vi.mock("../../features/calendar/getCurrentCalendarMode.js", () => ({
    getCurrentCalendarMode: vi.fn(),
}));

function mockRes() {
    return {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
    } as unknown as Response;
}

function mockRequest(body: unknown = {}, userId = "user-1") {
    return {
        body,
        user: { id: userId, email: "student@example.com", role: "student" },
    } as unknown as AuthenticatedRequest;
}

describe("calendar mode controllers", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("lets a student update their own stored mode", async () => {
        vi.mocked(userService.updateUser).mockResolvedValueOnce({ calendarMode: "holiday" } as never);
        vi.mocked(getCurrentCalendarMode).mockResolvedValueOnce("school");
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await updateMyCalendarMode(mockRequest({ mode: "holiday" }, "student-1"), res, next);

        expect(userService.updateUser).toHaveBeenCalledWith("student-1", { calendarMode: "holiday" });
        expect(res.json).toHaveBeenCalledWith({ mode: "holiday", suggestedMode: "school" });
        expect(next).not.toHaveBeenCalled();
    });

    it("rejects an attempted target-user write", async () => {
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await updateMyCalendarMode(mockRequest({ mode: "holiday", userId: "other-user" }), res, next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 400 }));
        expect(userService.updateUser).not.toHaveBeenCalled();
    });

    it("returns the stored mode together with the computed suggestion", async () => {
        vi.mocked(userService.getUserById).mockResolvedValueOnce({ calendarMode: "holiday" } as never);
        vi.mocked(getCurrentCalendarMode).mockResolvedValueOnce("school");
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await getMyCalendarMode(mockRequest({}, "student-1"), res, next);

        expect(userService.getUserById).toHaveBeenCalledWith("student-1");
        expect(res.json).toHaveBeenCalledWith({ mode: "holiday", suggestedMode: "school" });
    });

    it("initializes a missing profile with the computed mode", async () => {
        vi.mocked(userService.getUserById).mockRejectedValueOnce(new NotFoundError("User not found."));
        vi.mocked(getCurrentCalendarMode).mockResolvedValueOnce("holiday");
        vi.mocked(userService.createUser).mockResolvedValueOnce({ calendarMode: "holiday" } as never);
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await getMe(mockRequest({}, "student-1"), res, next);

        expect(userService.createUser).toHaveBeenCalledWith(expect.objectContaining({
            id: "student-1",
            calendarMode: "holiday",
        }));
        expect(next).not.toHaveBeenCalled();
    });
});
