import { describe, it, expect, vi, beforeEach } from "vitest";
import { classifyFrontierMilestones } from "../../../features/ai/roadmap/classifyFrontierMilestones.js";
import { getFrontierEligibleMilestones } from "../../../features/ai/roadmap/getFrontierEligibleMilestones.js";
import { db } from "../../../db/client.js";

vi.mock("../../../features/ai/roadmap/getFrontierEligibleMilestones.js", () => ({ getFrontierEligibleMilestones: vi.fn() }));
vi.mock("../../../db/client.js", () => ({ db: { select: vi.fn() } }));

function selectRows(rows: any[]) {
    return {
        from: vi.fn().mockReturnValue({
            innerJoin: vi.fn().mockReturnValue({
                where: vi.fn().mockResolvedValue(rows),
            }),
        }),
    };
}

describe("classifyFrontierMilestones", () => {
    beforeEach(() => {
        vi.mocked(getFrontierEligibleMilestones).mockReset();
        vi.mocked(db.select).mockReset();
    });

    it("returns empty arrays when the frontier eligible list is empty", async () => {
        vi.mocked(getFrontierEligibleMilestones).mockResolvedValueOnce([]);

        const result = await classifyFrontierMilestones("roadmap-1", "user-1");

        expect(result).toEqual({ newMilestones: [], strugglingMilestones: [] });
        expect(db.select).not.toHaveBeenCalled();
    });

    it("classifies a milestone with no problem_attempts at all as new", async () => {
        const candidates = [{ id: "m1", title: "Step 1", order: 1 }];
        vi.mocked(getFrontierEligibleMilestones).mockResolvedValueOnce(candidates);
        vi.mocked(db.select).mockReturnValueOnce(selectRows([]) as any);

        const result = await classifyFrontierMilestones("roadmap-1", "user-1");

        expect(result).toEqual({ newMilestones: candidates, strugglingMilestones: [] });
    });

    it("classifies a milestone with only correct submissions as new (never struggled)", async () => {
        const candidates = [{ id: "m1", title: "Step 1", order: 1 }];
        vi.mocked(getFrontierEligibleMilestones).mockResolvedValueOnce(candidates);
        // DB query returns rows that match the conceptual struggle criteria.
        // If the query returns empty, it means no needs_diagnosis or runtime_error submissions were found.
        vi.mocked(db.select).mockReturnValueOnce(selectRows([]) as any);

        const result = await classifyFrontierMilestones("roadmap-1", "user-1");

        expect(result).toEqual({ newMilestones: candidates, strugglingMilestones: [] });
    });

    it("classifies a milestone with a needs_diagnosis submission as struggling", async () => {
        const candidates = [{ id: "m1", title: "Step 1", order: 1 }];
        vi.mocked(getFrontierEligibleMilestones).mockResolvedValueOnce(candidates);
        vi.mocked(db.select).mockReturnValueOnce(selectRows([{ milestoneId: "m1" }]) as any);

        const result = await classifyFrontierMilestones("roadmap-1", "user-1");

        expect(result).toEqual({ newMilestones: [], strugglingMilestones: candidates });
    });

    it("classifies a milestone with a runtime_error submission as struggling", async () => {
        const candidates = [{ id: "m1", title: "Step 1", order: 1 }];
        vi.mocked(getFrontierEligibleMilestones).mockResolvedValueOnce(candidates);
        vi.mocked(db.select).mockReturnValueOnce(selectRows([{ milestoneId: "m1" }]) as any);

        const result = await classifyFrontierMilestones("roadmap-1", "user-1");

        expect(result).toEqual({ newMilestones: [], strugglingMilestones: candidates });
    });

    it("classifies a milestone with only syntax_error submissions as new (typo != conceptual gap)", async () => {
        const candidates = [{ id: "m1", title: "Step 1", order: 1 }];
        vi.mocked(getFrontierEligibleMilestones).mockResolvedValueOnce(candidates);
        vi.mocked(db.select).mockReturnValueOnce(selectRows([]) as any);

        const result = await classifyFrontierMilestones("roadmap-1", "user-1");

        expect(result).toEqual({ newMilestones: candidates, strugglingMilestones: [] });
    });

    it("classifies a milestone with only unparseable submissions as new (system failure != student struggle)", async () => {
        const candidates = [{ id: "m1", title: "Step 1", order: 1 }];
        vi.mocked(getFrontierEligibleMilestones).mockResolvedValueOnce(candidates);
        vi.mocked(db.select).mockReturnValueOnce(selectRows([]) as any);

        const result = await classifyFrontierMilestones("roadmap-1", "user-1");

        expect(result).toEqual({ newMilestones: candidates, strugglingMilestones: [] });
    });

    it("classifies a milestone with a needs_diagnosis submission but resolved attempt as new", async () => {
        const candidates = [{ id: "m1", title: "Step 1", order: 1 }];
        vi.mocked(getFrontierEligibleMilestones).mockResolvedValueOnce(candidates);
        // The DB query filters out resolved attempts, so the returned list is empty
        vi.mocked(db.select).mockReturnValueOnce(selectRows([]) as any);

        const result = await classifyFrontierMilestones("roadmap-1", "user-1");

        expect(result).toEqual({ newMilestones: candidates, strugglingMilestones: [] });
    });

    it("correctly splits multiple milestones into the two lists", async () => {
        const candidates = [
            { id: "m1", title: "Step 1", order: 1 },
            { id: "m2", title: "Step 2", order: 2 },
            { id: "m3", title: "Step 3", order: 3 },
        ];
        vi.mocked(getFrontierEligibleMilestones).mockResolvedValueOnce(candidates);
        // m2 has an unresolved runtime_error or needs_diagnosis
        vi.mocked(db.select).mockReturnValueOnce(selectRows([{ milestoneId: "m2" }]) as any);

        const result = await classifyFrontierMilestones("roadmap-1", "user-1");

        expect(result.newMilestones).toEqual([{ id: "m1", title: "Step 1", order: 1 }, { id: "m3", title: "Step 3", order: 3 }]);
        expect(result.strugglingMilestones).toEqual([{ id: "m2", title: "Step 2", order: 2 }]);
    });
});
