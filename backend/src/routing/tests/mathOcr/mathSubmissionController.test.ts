import { describe, it, expect, vi } from "vitest";
import { confirmMathSubmissionStepHandler } from "../../../controllers/mathSubmissionController.js";
import { confirmMathSubmissionStep } from "../../../features/ai/mathOcr/confirmMathSubmissionStep.js";
import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../../middlewares/authMiddleware.js";

vi.mock("../../../features/ai/mathOcr/confirmMathSubmissionStep", () => ({ confirmMathSubmissionStep: vi.fn() }));

function mockRes() {
    return {
        status: vi.fn().mockReturnThis(),
        send: vi.fn().mockReturnThis()
    } as unknown as Response;
}

describe("confirmMathSubmissionStepHandler", () => {
    it("rejects invalid stepId UUID", async () => {
        const req = { params: { stepId: "not-uuid" }, body: {}, user: { id: "u1" } } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await confirmMathSubmissionStepHandler(req, res, next);
        expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    });

    it("rejects invalid confirm body", async () => {
        const req = { params: { stepId: "123e4567-e89b-12d3-a456-426614174000" }, body: { bad: "field" }, user: { id: "u1" } } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await confirmMathSubmissionStepHandler(req, res, next);
        expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    });

    it("returns 204 on success", async () => {
        vi.mocked(confirmMathSubmissionStep).mockResolvedValueOnce(undefined);
        const req = { params: { stepId: "123e4567-e89b-12d3-a456-426614174000" }, body: { content: "y" }, user: { id: "u1" } } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await confirmMathSubmissionStepHandler(req, res, next);
        expect(res.status).toHaveBeenCalledWith(204);
    });

    it("forwards service errors to next", async () => {
        const serviceError = new Error("boom");
        vi.mocked(confirmMathSubmissionStep).mockRejectedValueOnce(serviceError);
        const req = { params: { stepId: "123e4567-e89b-12d3-a456-426614174000" }, body: {}, user: { id: "u1" } } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await confirmMathSubmissionStepHandler(req, res, next);
        expect(next).toHaveBeenCalledWith(serviceError);
    });
});
