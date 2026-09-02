import { describe, it, expect, vi, beforeEach } from "vitest";
import { getAnalyticsSummary } from "../../services/analytics.services.js";
import { db } from "../../db/client.js";

vi.mock("../../db/client.js", () => ({
    db: {
        select: vi.fn(),
    },
}));

function makeSelectChain(rows: any[]) {
    return {
        from: vi.fn().mockReturnValue({
            innerJoin: vi.fn().mockReturnValue({
                where: vi.fn().mockResolvedValue(rows),
            }),
            where: vi.fn().mockResolvedValue(rows),
        }),
    };
}

function makeMilestoneChain(rows: any[]) {
    return {
        from: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue(rows),
        }),
    };
}

function daysAgoISO(n: number): string {
    const d = new Date();
    d.setDate(d.getDate() - n);
    d.setHours(12, 0, 0, 0);
    return d.toISOString();
}

describe("getAnalyticsSummary", () => {
    beforeEach(() => {
        vi.mocked(db.select).mockReset();
    });

    it("returns zero streak and empty mastery when there are no submissions", async () => {
        vi.mocked(db.select)
            .mockReturnValueOnce(makeSelectChain([]) as any)
            .mockReturnValueOnce(makeMilestoneChain([]) as any);

        const result = await getAnalyticsSummary("user-1");

        expect(result.streakDays).toBe(0);
        expect(result.mastery.totalMilestones).toBe(0);
        expect(result.mastery.completionPercent).toBe(0);
    });

    it("computes mastery percentages from milestone progress values", async () => {
        const today = new Date().toISOString();

        vi.mocked(db.select)
            .mockReturnValueOnce(makeSelectChain([{ createdAt: today }]) as any)
            .mockReturnValueOnce(
                makeMilestoneChain([{ id: "rm-1" }]) as any
            )
            .mockReturnValueOnce(
                makeMilestoneChain([
                    { progress: "completed" },
                    { progress: "completed" },
                    { progress: "inProgress" },
                    { progress: "notStarted" },
                ]) as any
            );

        const result = await getAnalyticsSummary("user-1");

        expect(result.mastery.totalMilestones).toBe(4);
        expect(result.mastery.completed).toBe(2);
        expect(result.mastery.inProgress).toBe(1);
        expect(result.mastery.notStarted).toBe(1);
        expect(result.mastery.completionPercent).toBe(50);
    });

    it("builds a grid with 7 rows and 13 columns", async () => {
        vi.mocked(db.select)
            .mockReturnValueOnce(makeSelectChain([]) as any)
            .mockReturnValueOnce(makeMilestoneChain([]) as any);

        const result = await getAnalyticsSummary("user-1");

        expect(result.grid).toHaveLength(7);
        expect(result.grid[0]).toHaveLength(13);
    });

    it("marks today's cell active when a submission exists for today", async () => {
        const today = new Date();
        today.setHours(12, 0, 0, 0);

        vi.mocked(db.select)
            .mockReturnValueOnce(makeSelectChain([{ createdAt: today.toISOString() }]) as any)
            .mockReturnValueOnce(makeMilestoneChain([]) as any);

        const result = await getAnalyticsSummary("user-1");

        const lastRow = result.grid[6];
        const lastCell = lastRow[lastRow.length - 1];
        expect(lastCell).toBe(1);
    });

    it("counts a multi-day streak correctly when submissions span consecutive days", async () => {
        const submissions = [
            { createdAt: daysAgoISO(0) },
            { createdAt: daysAgoISO(1) },
            { createdAt: daysAgoISO(2) },
        ];

        vi.mocked(db.select)
            .mockReturnValueOnce(makeSelectChain(submissions) as any)
            .mockReturnValueOnce(makeMilestoneChain([]) as any);

        const result = await getAnalyticsSummary("user-1");

        expect(result.streakDays).toBe(3);
    });

    it("stops the streak at a gap day and does not count all-time activity as one streak", async () => {
        const submissions = [
            { createdAt: daysAgoISO(0) },
            { createdAt: daysAgoISO(2) },
        ];

        vi.mocked(db.select)
            .mockReturnValueOnce(makeSelectChain(submissions) as any)
            .mockReturnValueOnce(makeMilestoneChain([]) as any);

        const result = await getAnalyticsSummary("user-1");

        expect(result.streakDays).toBe(1);
    });

    it("aggregates milestones across multiple active roadmaps", async () => {
        const today = new Date().toISOString();

        vi.mocked(db.select)
            .mockReturnValueOnce(makeSelectChain([{ createdAt: today }]) as any)
            .mockReturnValueOnce(
                makeMilestoneChain([{ id: "rm-1" }, { id: "rm-2" }]) as any
            )
            .mockReturnValueOnce(
                makeMilestoneChain([
                    { progress: "completed" },
                    { progress: "completed" },
                    { progress: "notStarted" },
                    { progress: "inProgress" },
                    { progress: "completed" },
                ]) as any
            );

        const result = await getAnalyticsSummary("user-1");

        expect(result.mastery.totalMilestones).toBe(5);
        expect(result.mastery.completed).toBe(3);
        expect(result.mastery.inProgress).toBe(1);
        expect(result.mastery.notStarted).toBe(1);
        expect(result.mastery.completionPercent).toBe(60);
    });

    it("returns zero mastery gracefully when user has no active roadmaps", async () => {
        vi.mocked(db.select)
            .mockReturnValueOnce(makeSelectChain([]) as any)
            .mockReturnValueOnce(makeMilestoneChain([]) as any);

        const result = await getAnalyticsSummary("user-1");

        expect(result.mastery.totalMilestones).toBe(0);
        expect(result.mastery.completed).toBe(0);
        expect(result.mastery.inProgress).toBe(0);
        expect(result.mastery.notStarted).toBe(0);
        expect(result.mastery.completionPercent).toBe(0);
    });

    it("forwards db errors without swallowing them", async () => {
        vi.mocked(db.select).mockReturnValueOnce({
            from: vi.fn().mockReturnValue({
                innerJoin: vi.fn().mockReturnValue({
                    where: vi.fn().mockRejectedValue(new Error("db down")),
                }),
            }),
        } as any);

        await expect(getAnalyticsSummary("user-1")).rejects.toThrow("db down");
    });
});
