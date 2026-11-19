import { describe, it, expect, vi, beforeEach } from "vitest";
import { generateObject, NoObjectGeneratedError } from "ai";

vi.mock("../../../lib/ai/modelConfig.js", () => ({
    models: { reasoning: {} },
}));

import { createRoadmap } from "../../../features/ai/roadmap/createRoadmap.js";
import { db } from "../../../db/client.js";

vi.mock("ai", async () => {
    const actual = await vi.importActual<typeof import("ai")>("ai");
    return { ...actual, generateObject: vi.fn() };
    });

vi.mock("../../../db/client.js", () => ({
    db: {
        insert: vi.fn(),
        update: vi.fn(),
        select: vi.fn(),
    },
    }));

    // Helper: builds a fake chain that resolves to `rows` when awaited
    function fakeInsertChain(rows: any[]) {
    return {
        values: vi.fn().mockReturnValue({
        returning: vi.fn().mockResolvedValue(rows),
        }),
    };
    }

    function fakeUpdateChain() {
    return {
        set: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue(undefined),
        }),
    };
    }

    describe("createRoadmap", () => {
    beforeEach(() => {
        vi.mocked(generateObject).mockReset();
        vi.mocked(db.insert).mockReset();
        vi.mocked(db.update).mockReset();
    });

    it("creates a roadmap, milestones, and dependencies end to end", async () => {
        vi.mocked(db.insert)
        .mockReturnValueOnce(fakeInsertChain([{ id: "roadmap-1" }]) as any)
        .mockReturnValueOnce(fakeInsertChain([
            { id: "m1", order: 1 },
            { id: "m2", order: 2 },
        ]) as any)
        .mockReturnValueOnce(fakeInsertChain([]) as any);

        vi.mocked(db.update).mockReturnValueOnce(fakeUpdateChain() as any);

        vi.mocked(generateObject).mockResolvedValueOnce({
        object: {
            milestones: [
            { title: "Step 1", description: "d", order: 1, dependsOnOrder: [] },
            { title: "Step 2", description: "d", order: 2, dependsOnOrder: [1] },
            ],
        },
        } as any);

        const roadmapId = await createRoadmap("user-1", "Frontend developer");

        expect(roadmapId).toBe("roadmap-1");
        // 3rd insert call should be milestoneDependencies with one resolved row
        const depInsertCall = vi.mocked(db.insert).mock.results[2].value;
        expect(depInsertCall.values).toHaveBeenCalledWith([
        { milestoneId: "m2", dependsOnMilestoneId: "m1" },
        ]);
    });

    it("drops an unresolved dependency reference instead of crashing", async () => {
        vi.mocked(db.insert)
        .mockReturnValueOnce(fakeInsertChain([{ id: "roadmap-1" }]) as any)
        .mockReturnValueOnce(fakeInsertChain([{ id: "m1", order: 1 }]) as any);
        vi.mocked(db.update).mockReturnValueOnce(fakeUpdateChain() as any);

        vi.mocked(generateObject).mockResolvedValueOnce({
        object: {
            milestones: [
            { title: "Step 1", description: "d", order: 1, dependsOnOrder: [99] },
            ],
        },
        } as any);

        const roadmapId = await createRoadmap("user-1", "Some Topic");

        expect(roadmapId).toBe("roadmap-1");
        // only 2 inserts happened: roadmap, milestones — no dependency insert at all,
        // because there was nothing valid to insert
        expect(vi.mocked(db.insert)).toHaveBeenCalledTimes(2);
    });

    it("marks the roadmap as failed when AI generation fails", async () => {
    vi.mocked(db.insert).mockReturnValueOnce(fakeInsertChain([{ id: "roadmap-1" }]) as any);
    const failUpdateChain = fakeUpdateChain();
    vi.mocked(db.update).mockReturnValueOnce(failUpdateChain as any);

    vi.mocked(generateObject).mockRejectedValueOnce(
        new NoObjectGeneratedError({ message: "bad shape" } as any)
    );

    await expect(createRoadmap("user-1", "Malformed topic")).rejects.toMatchObject({
        code: "AI_PROVIDER_ERROR",
    });

    expect(failUpdateChain.set).toHaveBeenCalledWith(
        expect.objectContaining({ status: "failed" })
    );
});

    it("still throws the original AI error even if marking the roadmap as failed also fails", async () => {
        vi.mocked(db.insert).mockReturnValueOnce(fakeInsertChain([{ id: "roadmap-1" }]) as any);

        // simulate the update-to-failed call itself throwing
        vi.mocked(db.update).mockReturnValueOnce({
        set: vi.fn().mockReturnValue({
            where: vi.fn().mockRejectedValue(new Error("DB connection lost")),
        }),
        } as any);

        vi.mocked(generateObject).mockRejectedValueOnce(
        new NoObjectGeneratedError({ message: "bad shape" } as any)
        );

        // the ORIGINAL AIProviderError must still be what's thrown — not the update failure
        await expect(createRoadmap("user-1", "Malformed topic")).rejects.toMatchObject({
        code: "AI_PROVIDER_ERROR",
        });
    });

        it("marks the roadmap as failed if the milestones insert itself fails", async () => {
        vi.mocked(db.insert)
        .mockReturnValueOnce(fakeInsertChain([{ id: "roadmap-1" }]) as any)
        .mockReturnValueOnce({
            values: vi.fn().mockReturnValue({
            returning: vi.fn().mockRejectedValue(new Error("unique constraint violation")),
            }),
        } as any);

        const failUpdateChain = fakeUpdateChain();
        vi.mocked(db.update).mockReturnValueOnce(failUpdateChain as any);

        vi.mocked(generateObject).mockResolvedValueOnce({
        object: {
            milestones: [{ title: "Step 1", description: "d", order: 1, dependsOnOrder: [] }],
        },
        } as any);

        await expect(createRoadmap("user-1", "Any topic")).rejects.toThrow("unique constraint violation");

        expect(failUpdateChain.set).toHaveBeenCalledWith(
        expect.objectContaining({ status: "failed" })
        );
    });

    it("propagates AIProviderError and does not attempt any inserts after roadmap row", async () => {
        vi.mocked(db.insert).mockReturnValueOnce(fakeInsertChain([{ id: "roadmap-1" }]) as any);
        vi.mocked(generateObject).mockRejectedValueOnce(
        new NoObjectGeneratedError({ message: "bad shape" } as any)
        );

        await expect(createRoadmap("user-1", "Malformed topic")).rejects.toMatchObject({
        code: "AI_PROVIDER_ERROR",
        });

        // only the roadmap insert happened — milestones insert never ran
        expect(vi.mocked(db.insert)).toHaveBeenCalledTimes(1);
    });
});

describe("retryRoadmap", () => {
    beforeEach(() => {
        vi.mocked(generateObject).mockReset();
        vi.mocked(db.insert).mockReset();
        vi.mocked(db.update).mockReset();
        vi.mocked(db.select).mockReset();
    });

    const mockSelectChain = (rows: any[]) => ({
        from: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue(rows)
        })
    });

    it("successfully retries a failed roadmap", async () => {
        const { retryRoadmap } = await import("../../../features/ai/roadmap/createRoadmap.js");
        const fakeRoadmap = { id: "roadmap-1", userId: "user-1", status: "failed", topic: "Some Topic" };
        vi.mocked(db.select).mockReturnValue(mockSelectChain([fakeRoadmap]) as any);

        vi.mocked(db.insert)
            .mockReturnValueOnce(fakeInsertChain([
                { id: "m1", order: 1 },
            ]) as any)
            .mockReturnValueOnce(fakeInsertChain([]) as any);
        
        const updateChainGenerating = fakeUpdateChain();
        const updateChainActive = fakeUpdateChain();
        vi.mocked(db.update)
            .mockReturnValueOnce(updateChainGenerating as any)
            .mockReturnValueOnce(updateChainActive as any);
        
        vi.mocked(generateObject).mockResolvedValueOnce({
            object: { milestones: [{ title: "Step 1", description: "d", order: 1, dependsOnOrder: [] }] },
        } as any);

        const roadmapId = await retryRoadmap("user-1", "roadmap-1");
        expect(roadmapId).toBe("roadmap-1");
        expect(updateChainGenerating.set).toHaveBeenCalledWith(
            expect.objectContaining({ status: "generating" })
        );
        expect(updateChainActive.set).toHaveBeenCalledWith(
            expect.objectContaining({ status: "active" })
        );
    });

    it("rejects retry if roadmap is not in failed state", async () => {
        const { retryRoadmap } = await import("../../../features/ai/roadmap/createRoadmap.js");
        const fakeRoadmap = { id: "roadmap-1", userId: "user-1", status: "active", topic: "Some Topic" };
        vi.mocked(db.select).mockReturnValue(mockSelectChain([fakeRoadmap]) as any);

        await expect(retryRoadmap("user-1", "roadmap-1")).rejects.toMatchObject({
            code: "INVALID_STATE"
        });
    });

    it("rejects retry by a non-owning user", async () => {
        const { retryRoadmap } = await import("../../../features/ai/roadmap/createRoadmap.js");
        const fakeRoadmap = { id: "roadmap-1", userId: "user-2", status: "failed", topic: "Some Topic" };
        vi.mocked(db.select).mockReturnValue(mockSelectChain([fakeRoadmap]) as any);

        await expect(retryRoadmap("user-1", "roadmap-1")).rejects.toMatchObject({
            code: "FORBIDDEN"
        });
    });

    it("fails again and updates status consistently", async () => {
        const { retryRoadmap } = await import("../../../features/ai/roadmap/createRoadmap.js");
        const fakeRoadmap = { id: "roadmap-1", userId: "user-1", status: "failed", topic: "Some Topic" };
        vi.mocked(db.select).mockReturnValue(mockSelectChain([fakeRoadmap]) as any);
        
        const updateChainGenerating = fakeUpdateChain();
        const updateChainFailed = fakeUpdateChain();
        vi.mocked(db.update)
            .mockReturnValueOnce(updateChainGenerating as any)
            .mockReturnValueOnce(updateChainFailed as any);
        
        vi.mocked(generateObject).mockRejectedValueOnce(
            new NoObjectGeneratedError({ message: "bad shape" } as any)
        );

        await expect(retryRoadmap("user-1", "roadmap-1")).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR",
        });

        expect(updateChainFailed.set).toHaveBeenCalledWith(
            expect.objectContaining({ status: "failed" })
        );
    });
});