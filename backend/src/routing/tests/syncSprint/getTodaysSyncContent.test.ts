import { describe, it, expect, vi, beforeEach } from "vitest";
import { getTodaysSyncContent } from "../../../features/ai/syncSprint/getTodaysSyncContent.js";
import { classifyFrontierMilestones } from "../../../features/ai/roadmap/classifyFrontierMilestones.js";
import { getStudentWeaknesses } from "../../../services/studentMastery.service.js";
import { retrieveRelevantContext } from "../../../services/rag.service.js";
import { db } from "../../../db/client.js";

vi.mock("../../../features/ai/roadmap/classifyFrontierMilestones.js", () => ({ classifyFrontierMilestones: vi.fn() }));
vi.mock("../../../services/studentMastery.service.js", () => ({ getStudentWeaknesses: vi.fn() }));
vi.mock("../../../services/rag.service.js", () => ({ retrieveRelevantContext: vi.fn() }));
vi.mock("../../../db/client.js", () => ({ db: { select: vi.fn() } }));

function mockActiveRoadmaps(roadmaps: any[]) {
    vi.mocked(db.select).mockReturnValue({
        from: vi.fn().mockReturnThis(),
        where: vi.fn().mockResolvedValue(roadmaps),
    } as any);
}

describe("getTodaysSyncContent", () => {
    beforeEach(() => {
        vi.mocked(classifyFrontierMilestones).mockReset();
        vi.mocked(getStudentWeaknesses).mockReset().mockResolvedValue([]);
        vi.mocked(retrieveRelevantContext).mockReset().mockResolvedValue([]);
        vi.mocked(db.select).mockReset();
    });

    const WEDNESDAY = new Date("2026-08-12T12:00:00Z"); // Midweek
    const SATURDAY = new Date("2026-08-15T12:00:00Z"); // Weekend

    it("returns empty array if no active roadmaps exist", async () => {
        mockActiveRoadmaps([]);
        const result = await getTodaysSyncContent("user-1", WEDNESDAY);
        expect(result).toEqual([]);
        expect(classifyFrontierMilestones).not.toHaveBeenCalled();
    });

    it("midweek: returns first newMilestone if available", async () => {
        mockActiveRoadmaps([{ id: "r1", topic: "Math" }]);
        vi.mocked(classifyFrontierMilestones).mockResolvedValueOnce({
            newMilestones: [{ id: "m1", title: "M1", order: 2 }, { id: "m2", title: "M2", order: 1 }],
            strugglingMilestones: [],
        });

        const result = await getTodaysSyncContent("user-1", WEDNESDAY);
        
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({
            roadmapId: "r1",
            roadmapTopic: "Math",
            window: "midweek",
            listSource: "new",
            milestone: { id: "m2", title: "M2", order: 1 } // sorted by order
        });
    });

    it("midweek: returns empty if newMilestones is empty (no fallback to struggling)", async () => {
        mockActiveRoadmaps([{ id: "r1", topic: "Math" }]);
        vi.mocked(classifyFrontierMilestones).mockResolvedValueOnce({
            newMilestones: [],
            strugglingMilestones: [{ id: "m1", title: "M1", order: 1 }],
        });

        const result = await getTodaysSyncContent("user-1", WEDNESDAY);
        
        expect(result).toEqual([]);
    });

    it("weekend: returns first strugglingMilestone if available", async () => {
        mockActiveRoadmaps([{ id: "r1", topic: "Math" }]);
        vi.mocked(classifyFrontierMilestones).mockResolvedValueOnce({
            newMilestones: [{ id: "m2", title: "M2", order: 2 }],
            strugglingMilestones: [{ id: "m1", title: "M1", order: 1 }],
        });

        const result = await getTodaysSyncContent("user-1", SATURDAY);
        
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({
            roadmapId: "r1",
            roadmapTopic: "Math",
            window: "weekend",
            listSource: "struggling",
            milestone: { id: "m1", title: "M1", order: 1 }
        });
    });

    it("weekend: falls back to first newMilestone if strugglingMilestones is empty", async () => {
        mockActiveRoadmaps([{ id: "r1", topic: "Math" }]);
        vi.mocked(classifyFrontierMilestones).mockResolvedValueOnce({
            newMilestones: [{ id: "m2", title: "M2", order: 2 }],
            strugglingMilestones: [],
        });

        const result = await getTodaysSyncContent("user-1", SATURDAY);
        
        expect(result).toHaveLength(1);
        expect(result[0]).toEqual({
            roadmapId: "r1",
            roadmapTopic: "Math",
            window: "weekend",
            listSource: "new",
            milestone: { id: "m2", title: "M2", order: 2 }
        });
    });

    it("aggregates across multiple roadmaps and skips those with no content", async () => {
        mockActiveRoadmaps([
            { id: "r1", topic: "Math" },
            { id: "r2", topic: "Physics" },
            { id: "r3", topic: "History" }
        ]);

        // r1: has new content
        vi.mocked(classifyFrontierMilestones).mockResolvedValueOnce({
            newMilestones: [{ id: "m1", title: "M1", order: 1 }],
            strugglingMilestones: []
        });
        
        // r2: no new content (should return empty since it's midweek)
        vi.mocked(classifyFrontierMilestones).mockResolvedValueOnce({
            newMilestones: [],
            strugglingMilestones: [{ id: "m2", title: "M2", order: 1 }]
        });

        // r3: has new content
        vi.mocked(classifyFrontierMilestones).mockResolvedValueOnce({
            newMilestones: [{ id: "m3", title: "M3", order: 1 }],
            strugglingMilestones: []
        });

        const result = await getTodaysSyncContent("user-1", WEDNESDAY);
        
        expect(result).toHaveLength(2);
        expect(result.map(r => r.roadmapId)).toEqual(["r1", "r3"]);
    });

    it("enriches result with weakness and retrieved context chunks when weakness exists", async () => {
        mockActiveRoadmaps([{ id: "r1", topic: "Math" }]);
        vi.mocked(classifyFrontierMilestones).mockResolvedValueOnce({
            newMilestones: [{ id: "m1", title: "Linear Equations", order: 1 }],
            strugglingMilestones: [],
        });
        vi.mocked(getStudentWeaknesses).mockResolvedValueOnce([
            {
                id: "w1",
                milestoneId: "m1",
                milestoneTitle: "Linear Equations",
                misconception: "Sign flip on negative coefficients",
                frequency: 4,
                lastObservedAt: new Date(),
            },
        ]);
        vi.mocked(retrieveRelevantContext).mockResolvedValueOnce([
            "Always reverse inequality when dividing by negative",
        ]);

        const result = await getTodaysSyncContent("user-1", WEDNESDAY);

        expect(result).toHaveLength(1);
        expect(retrieveRelevantContext).toHaveBeenCalledWith("user-1", "Sign flip on negative coefficients", 3);
        expect(result[0]).toEqual({
            roadmapId: "r1",
            roadmapTopic: "Math",
            window: "midweek",
            listSource: "new",
            milestone: { id: "m1", title: "Linear Equations", order: 1 },
            misconception: "Sign flip on negative coefficients",
            contextChunks: ["Always reverse inequality when dividing by negative"],
        });
    });
});
