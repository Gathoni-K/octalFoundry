import { describe, it, expect, vi, beforeEach } from "vitest";
import { setPaceCheckpointHandler, getPaceCheckpointHandler } from "../../../controllers/paceCheckpointController.js";
import { setPaceCheckpoint } from "../../../features/ai/roadmap/setPaceCheckpoint.js";
import { getCurrentPaceCheckpoint } from "../../../features/ai/roadmap/getCurrentPaceCheckpoint.js";
import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../../middleware/authMiddleware.js";

vi.mock("../../../features/ai/roadmap/setPaceCheckpoint.js", () => ({
    setPaceCheckpoint: vi.fn(),
}));

vi.mock("../../../features/ai/roadmap/getCurrentPaceCheckpoint.js", () => ({
    getCurrentPaceCheckpoint: vi.fn(),
}));

function mockRes() {
    return {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
    } as unknown as Response;
}

const ROADMAP_ID = "c47b56f8-4dc1-4f11-9e8a-b15da07d7f98";
const MILESTONE_ID = "a8b29c10-5ef2-4bc3-9567-c19827364501";

describe("Pace Checkpoint Controller", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("successfully sets checkpoint via standard body payload and returns 200", async () => {
        vi.mocked(setPaceCheckpoint).mockResolvedValueOnce({
            checkpointId: "cp-1",
            roadmapId: ROADMAP_ID,
            checkpointMilestoneId: MILESTONE_ID,
            source: "student",
        });

        const req = {
            user: { id: "user-123" },
            body: {
                roadmapId: ROADMAP_ID,
                checkpointMilestoneId: MILESTONE_ID,
            },
            params: {},
        } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await setPaceCheckpointHandler(req, res, next);

        expect(setPaceCheckpoint).toHaveBeenCalledWith({
            source: "student",
            userId: "user-123",
            roadmapId: ROADMAP_ID,
            checkpointMilestoneId: MILESTONE_ID,
        });
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
            checkpointId: "cp-1",
            roadmapId: ROADMAP_ID,
            checkpointMilestoneId: MILESTONE_ID,
            source: "student",
        });
        expect(next).not.toHaveBeenCalled();
    });

    it("successfully sets checkpoint via route params URL /roadmaps/:roadmapId/pace-checkpoint", async () => {
        vi.mocked(setPaceCheckpoint).mockResolvedValueOnce({
            checkpointId: "cp-2",
            roadmapId: ROADMAP_ID,
            checkpointMilestoneId: MILESTONE_ID,
            source: "student",
        });

        const req = {
            user: { id: "user-123" },
            params: { roadmapId: ROADMAP_ID },
            body: { checkpointMilestoneId: MILESTONE_ID },
        } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await setPaceCheckpointHandler(req, res, next);

        expect(setPaceCheckpoint).toHaveBeenCalledWith({
            source: "student",
            userId: "user-123",
            roadmapId: ROADMAP_ID,
            checkpointMilestoneId: MILESTONE_ID,
        });
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
            checkpointId: "cp-2",
            roadmapId: ROADMAP_ID,
            checkpointMilestoneId: MILESTONE_ID,
            source: "student",
        });
        expect(next).not.toHaveBeenCalled();
    });

    it("retrieves current pace checkpoint successfully", async () => {
        const mockCheckpoint = {
            checkpointMilestoneId: MILESTONE_ID,
            checkpointMilestoneOrder: 3,
            source: "student" as const,
            setAt: new Date("2026-11-20T10:00:00Z"),
        };
        vi.mocked(getCurrentPaceCheckpoint).mockResolvedValueOnce(mockCheckpoint);

        const req = {
            user: { id: "user-123" },
            params: { roadmapId: ROADMAP_ID },
        } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await getPaceCheckpointHandler(req, res, next);

        expect(getCurrentPaceCheckpoint).toHaveBeenCalledWith(
            ROADMAP_ID,
            "user-123"
        );
        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({ checkpoint: mockCheckpoint });
        expect(next).not.toHaveBeenCalled();
    });

    it("calls next with ValidationError when roadmap ID is invalid", async () => {
        const req = {
            user: { id: "user-123" },
            params: { roadmapId: "invalid-uuid" },
            body: { checkpointMilestoneId: MILESTONE_ID },
        } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await setPaceCheckpointHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(
            expect.objectContaining({ code: "VALIDATION_ERROR" })
        );
        expect(setPaceCheckpoint).not.toHaveBeenCalled();
    });
});
