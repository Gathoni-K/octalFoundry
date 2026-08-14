import { describe, it, expect, vi, beforeEach } from "vitest";
import { getFrontierEligibleMilestones } from "../../../features/ai/roadmap/getFrontierEligibleMilestones.js";
import { getCurrentPaceCheckpoint } from "../../../features/ai/roadmap/getCurrentPaceCheckpoint.js";
import { db } from "../../../db/client.js";

vi.mock("../../../features/ai/roadmap/getCurrentPaceCheckpoint.js", () => ({ getCurrentPaceCheckpoint: vi.fn() }));
vi.mock("../../../db/client", () => ({ db: { select: vi.fn() } }));

function selectRows(rows: any[]) {
    return {
        from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue(rows),
        }),
    };
    }

    describe("getFrontierEligibleMilestones", () => {
    beforeEach(() => {
        vi.mocked(getCurrentPaceCheckpoint).mockReset();
        vi.mocked(db.select).mockReset();
    });

    it("returns an empty array when no checkpoint is set", async () => {
        vi.mocked(getCurrentPaceCheckpoint).mockResolvedValueOnce(null);

        const result = await getFrontierEligibleMilestones("roadmap-1", "user-1");

        expect(result).toEqual([]);
        expect(db.select).not.toHaveBeenCalled();
    });

    it("returns all candidates when none have dependencies", async () => {
        vi.mocked(getCurrentPaceCheckpoint).mockResolvedValueOnce({
        checkpointMilestoneId: "m3", checkpointMilestoneOrder: 3, source: "student", setAt: new Date(),
        });
        vi.mocked(db.select)
        .mockReturnValueOnce(selectRows([
            { id: "m1", title: "Step 1", order: 1 },
            { id: "m2", title: "Step 2", order: 2 },
        ]) as any)
        .mockReturnValueOnce(selectRows([]) as any); // no dependency rows

        const result = await getFrontierEligibleMilestones("roadmap-1", "user-1");

        expect(result).toHaveLength(2);
    });

    it("includes a milestone whose single dependency is completed", async () => {
        vi.mocked(getCurrentPaceCheckpoint).mockResolvedValueOnce({
        checkpointMilestoneId: "m2", checkpointMilestoneOrder: 2, source: "student", setAt: new Date(),
        });
        vi.mocked(db.select)
        .mockReturnValueOnce(selectRows([{ id: "m2", title: "Step 2", order: 2 }]) as any)
        .mockReturnValueOnce(selectRows([{ milestoneId: "m2", dependsOnMilestoneId: "m1" }]) as any)
        .mockReturnValueOnce(selectRows([]) as any); // m1 not in incomplete list -> completed

        const result = await getFrontierEligibleMilestones("roadmap-1", "user-1");

        expect(result.map((r) => r.id)).toEqual(["m2"]);
    });

    it("excludes a milestone whose single dependency is not completed", async () => {
        vi.mocked(getCurrentPaceCheckpoint).mockResolvedValueOnce({
        checkpointMilestoneId: "m2", checkpointMilestoneOrder: 2, source: "student", setAt: new Date(),
        });
        vi.mocked(db.select)
        .mockReturnValueOnce(selectRows([{ id: "m2", title: "Step 2", order: 2 }]) as any)
        .mockReturnValueOnce(selectRows([{ milestoneId: "m2", dependsOnMilestoneId: "m1" }]) as any)
        .mockReturnValueOnce(selectRows([{ id: "m1" }]) as any); // m1 incomplete

        const result = await getFrontierEligibleMilestones("roadmap-1", "user-1");

        expect(result).toEqual([]);
    });

    it("excludes a milestone when one of two dependencies is incomplete (partial completion is not enough)", async () => {
        vi.mocked(getCurrentPaceCheckpoint).mockResolvedValueOnce({
        checkpointMilestoneId: "m3", checkpointMilestoneOrder: 3, source: "student", setAt: new Date(),
        });
        vi.mocked(db.select)
        .mockReturnValueOnce(selectRows([{ id: "m3", title: "Step 3", order: 3 }]) as any)
        .mockReturnValueOnce(selectRows([
            { milestoneId: "m3", dependsOnMilestoneId: "m1" },
            { milestoneId: "m3", dependsOnMilestoneId: "m2" },
        ]) as any)
        .mockReturnValueOnce(selectRows([{ id: "m2" }]) as any); // m2 incomplete, m1 fine

        const result = await getFrontierEligibleMilestones("roadmap-1", "user-1");

        expect(result).toEqual([]);
    });

    it("includes a milestone exactly at the checkpoint boundary", async () => {
        vi.mocked(getCurrentPaceCheckpoint).mockResolvedValueOnce({
        checkpointMilestoneId: "m2", checkpointMilestoneOrder: 2, source: "student", setAt: new Date(),
        });
        vi.mocked(db.select)
        .mockReturnValueOnce(selectRows([{ id: "m2", title: "Step 2", order: 2 }]) as any)
        .mockReturnValueOnce(selectRows([]) as any);

        const result = await getFrontierEligibleMilestones("roadmap-1", "user-1");

        expect(result.map((r) => r.id)).toContain("m2");
    });

    it("returns an empty array with no dependency query when no candidates exist below the checkpoint", async () => {
        vi.mocked(getCurrentPaceCheckpoint).mockResolvedValueOnce({
        checkpointMilestoneId: "m1", checkpointMilestoneOrder: 1, source: "student", setAt: new Date(),
        });
        vi.mocked(db.select).mockReturnValueOnce(selectRows([]) as any);

        const result = await getFrontierEligibleMilestones("roadmap-1", "user-1");

        expect(result).toEqual([]);
        expect(db.select).toHaveBeenCalledTimes(1); // only the candidates query ran
    });

    it("includes a milestone whose checkpoint was set by the algorithm (source does not affect eligibility logic)", async () => {
        vi.mocked(getCurrentPaceCheckpoint).mockResolvedValueOnce({
        checkpointMilestoneId: "m1", checkpointMilestoneOrder: 1, source: "algorithm", setAt: new Date(),
        });
        vi.mocked(db.select)
        .mockReturnValueOnce(selectRows([{ id: "m1", title: "Step 1", order: 1 }]) as any)
        .mockReturnValueOnce(selectRows([]) as any);

        const result = await getFrontierEligibleMilestones("roadmap-1", "user-1");

        expect(result.map((r) => r.id)).toContain("m1");
    });
});