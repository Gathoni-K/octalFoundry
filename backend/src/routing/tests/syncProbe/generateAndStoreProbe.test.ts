import { describe, it, expect, vi, beforeEach } from "vitest";
import { generateAndStoreProbe } from "../../../features/ai/syncProbe/generateAndStoreProbe.js";
import { getTodaysSyncContent } from "../../../features/ai/syncSprint/getTodaysSyncContent.js";
import { generateProbingQuestion } from "../../../features/ai/syncProbe/generateProbingQuestion.js";
import { db } from "../../../db/client.js";

vi.mock("../../../features/ai/syncSprint/getTodaysSyncContent.js", () => ({
    getTodaysSyncContent: vi.fn(),
}));

vi.mock("../../../features/ai/syncProbe/generateProbingQuestion.js", () => ({
    generateProbingQuestion: vi.fn(),
}));

vi.mock("../../../db/client.js", () => ({
    db: {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        where: vi.fn(),
        insert: vi.fn().mockReturnThis(),
        values: vi.fn().mockReturnThis(),
        returning: vi.fn(),
    },
}));

describe("generateAndStoreProbe", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("returns empty array if no midweek results", async () => {
        vi.mocked(getTodaysSyncContent).mockResolvedValueOnce([]);
        const result = await generateAndStoreProbe("user1");
        expect(result).toEqual([]);
    });

    it("fetches description, generates question, inserts row and returns array", async () => {
        vi.mocked(getTodaysSyncContent).mockResolvedValueOnce([
            { window: "midweek", milestone: { id: "m1", title: "T1", order: 1 } } as any
        ]);

        vi.mocked((db as any).where).mockResolvedValueOnce([{ description: "D1", title: "T1" }]);
        vi.mocked(generateProbingQuestion).mockResolvedValueOnce({ question: "Q1" });
        vi.mocked((db as any).returning).mockResolvedValueOnce([{ id: "p1", question: "Q1" }]);

        const result = await generateAndStoreProbe("user1");
        expect(result).toEqual([{ id: "p1", question: "Q1", milestoneTitle: "T1", misconception: null }]);
    });

    it("passes contextChunks and misconception to generateProbingQuestion when present", async () => {
        vi.mocked(getTodaysSyncContent).mockResolvedValueOnce([
            {
                window: "midweek",
                milestone: { id: "m1", title: "T1", order: 1 },
                contextChunks: ["Excerpt 1"],
                misconception: "Sign flip error",
            } as any
        ]);

        vi.mocked((db as any).where).mockResolvedValueOnce([{ description: "D1", title: "T1" }]);
        vi.mocked(generateProbingQuestion).mockResolvedValueOnce({ question: "Targeted Q" });
        vi.mocked((db as any).returning).mockResolvedValueOnce([{ id: "p1", question: "Targeted Q" }]);

        const result = await generateAndStoreProbe("user1");
        expect(result).toEqual([{ id: "p1", question: "Targeted Q", milestoneTitle: "T1", misconception: "Sign flip error" }]);
        expect(generateProbingQuestion).toHaveBeenCalledWith({
            milestoneTitle: "T1",
            milestoneDescription: "D1",
            contextChunks: ["Excerpt 1"],
            misconception: "Sign flip error",
        });
    });

    it("propagates AIProviderError", async () => {
        vi.mocked(getTodaysSyncContent).mockResolvedValueOnce([
            { window: "midweek", milestone: { id: "m1", title: "T1", order: 1 } } as any
        ]);
        vi.mocked((db as any).where).mockResolvedValueOnce([{ description: "D1", title: "T1" }]);
        vi.mocked(generateProbingQuestion).mockRejectedValueOnce(new Error("AI_ERROR"));

        await expect(generateAndStoreProbe("user1")).rejects.toThrow("AI_ERROR");
    });
});
