import { describe, it, expect, vi } from "vitest";
import { createDiagnosisHandler, getStudentWeaknessesHandler } from "../../controllers/diagnosisController.js";
import { createDiagnosis } from "../../features/ai/conceptDiagnosis/createDiagnosis.js";
import * as studentMasteryService from "../../services/studentMastery.service.js";
import { db } from "../../db/client.js";
import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../middleware/authMiddleware.js";

vi.mock("../../features/ai/conceptDiagnosis/createDiagnosis.js", () => ({ createDiagnosis: vi.fn() }));
vi.mock("../../services/studentMastery.service.js", () => ({ getStudentWeaknesses: vi.fn() }));
vi.mock("../../db/client.js", () => ({ db: { select: vi.fn() } }));

function mockRes() {
    return { status: vi.fn().mockReturnThis(), json: vi.fn().mockReturnThis() } as unknown as Response;
}

function selectSingleRow(rows: any[]) {
    return {
        from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue(rows),
        }),
    };
}

const validBody = {
    submissionId: "123e4567-e89b-12d3-a456-426614174000",
    problemAttemptId: "123e4567-e89b-12d3-a456-426614174001",
};

describe("createDiagnosisHandler", () => {
    it("rejects an invalid request body", async () => {
    const req = { body: { submissionId: "not-a-uuid" }, user: { id: "user-1" } } as unknown as AuthenticatedRequest;
    const res = mockRes();
    const next = vi.fn() as NextFunction;

    await createDiagnosisHandler(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    expect(createDiagnosis).not.toHaveBeenCalled();
    });

    it("returns ForbiddenError when the attempt does not belong to the requesting user", async () => {
    vi.mocked(db.select).mockReturnValueOnce(selectSingleRow([{ userId: "someone-else" }]) as any);

    const req = { body: validBody, user: { id: "user-1" } } as unknown as AuthenticatedRequest;
    const res = mockRes();
    const next = vi.fn() as NextFunction;

    await createDiagnosisHandler(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "FORBIDDEN" }));
    expect(createDiagnosis).not.toHaveBeenCalled();
    });

    it("returns ForbiddenError when the attempt does not exist at all", async () => {
    vi.mocked(db.select).mockReturnValueOnce(selectSingleRow([]) as any);

    const req = { body: validBody, user: { id: "user-1" } } as unknown as AuthenticatedRequest;
    const res = mockRes();
    const next = vi.fn() as NextFunction;

    await createDiagnosisHandler(req, res, next);

    expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "FORBIDDEN" }));
    });

    it("returns a formatted, hedged diagnosis on success", async () => {
    vi.mocked(db.select).mockReturnValueOnce(selectSingleRow([{ userId: "user-1" }]) as any);
    vi.mocked(createDiagnosis).mockResolvedValueOnce({
        diagnosisId: "diag-1",
        misconception: "Sign error",
        confidence: "medium",
        evidence: "...",
    });

    const req = { body: validBody, user: { id: "user-1" } } as unknown as AuthenticatedRequest;
    const res = mockRes();
    const next = vi.fn() as NextFunction;

    await createDiagnosisHandler(req, res, next);

    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(
    expect.objectContaining({ message: expect.stringContaining("This might be what's going on") })
    );
});

    it("forwards service errors to next", async () => {
    vi.mocked(db.select).mockReturnValueOnce(selectSingleRow([{ userId: "user-1" }]) as any);
    const serviceError = new Error("boom");
    vi.mocked(createDiagnosis).mockRejectedValueOnce(serviceError);

    const req = { body: validBody, user: { id: "user-1" } } as unknown as AuthenticatedRequest;
    const res = mockRes();
    const next = vi.fn() as NextFunction;

    await createDiagnosisHandler(req, res, next);

    expect(next).toHaveBeenCalledWith(serviceError);
    });
});

describe("getStudentWeaknessesHandler", () => {
    it("returns weaknesses for authenticated user", async () => {
        const mockWeaknesses = [
            {
                id: "w-1",
                milestoneId: "m-1",
                milestoneTitle: "Linear Equations",
                misconception: "Added 5 instead of subtracting",
                frequency: 3,
                lastObservedAt: new Date().toISOString(),
            },
        ];
        vi.mocked(studentMasteryService.getStudentWeaknesses).mockResolvedValueOnce(mockWeaknesses);

        const req = { user: { id: "user-1" } } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await getStudentWeaknessesHandler(req, res, next);

        expect(studentMasteryService.getStudentWeaknesses).toHaveBeenCalledWith("user-1");
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({ weaknesses: mockWeaknesses });
    });

    it("forwards errors to next", async () => {
        const err = new Error("db failure");
        vi.mocked(studentMasteryService.getStudentWeaknesses).mockRejectedValueOnce(err);

        const req = { user: { id: "user-1" } } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await getStudentWeaknessesHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(err);
    });
});