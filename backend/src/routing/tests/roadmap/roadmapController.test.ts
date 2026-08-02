import { describe, it, expect, vi } from "vitest";
import { createRoadmapHandler } from "../../../controllers/roadmapController.js";
import { createRoadmap } from "../../../features/ai/roadmap/createRoadmap.js";
import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../../middlewares/authMiddleware.js";

vi.mock("../../../features/ai/roadmap/createRoadmap", () => ({
    createRoadmap: vi.fn(),
}));

function mockRes() {
    return {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
    } as unknown as Response;
}

describe("createRoadmapHandler", () => {
    it("calls next with ValidationError when topic is empty", async () => {
        const req = { body: { topic: "" }, user: { id: "user-1" } } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await createRoadmapHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(
        expect.objectContaining({ code: "VALIDATION_ERROR" })
        );
        expect(createRoadmap).not.toHaveBeenCalled();
    });

    it("calls next with ValidationError when topic exceeds 200 characters", async () => {
        const req = { body: { topic: "a".repeat(201) }, user: { id: "user-1" } } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await createRoadmapHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(
        expect.objectContaining({ code: "VALIDATION_ERROR" })
        );
    });

    it("returns 201 with roadmapId on success", async () => {
        vi.mocked(createRoadmap).mockResolvedValueOnce("roadmap-1");
        const req = { body: { topic: "Frontend developer" }, user: { id: "user-1" } } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await createRoadmapHandler(req, res, next);

        expect(res.status).toHaveBeenCalledWith(201);
        expect(res.json).toHaveBeenCalledWith({ roadmapId: "roadmap-1" });
    });

    it("forwards service errors to next instead of handling them inline", async () => {
        const serviceError = new Error("boom");
        vi.mocked(createRoadmap).mockRejectedValueOnce(serviceError);
        const req = { body: { topic: "Frontend developer" }, user: { id: "user-1" } } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await createRoadmapHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(serviceError);
        expect(res.status).not.toHaveBeenCalled();
    });
});