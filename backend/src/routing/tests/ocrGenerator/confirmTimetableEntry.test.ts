import { describe, it, expect, vi, beforeEach } from "vitest";
import { confirmTimetableEntry } from "../../../features/ai/ocrGenerator/confirmTimetableEntry.js";
import { db } from "../../../db/client.js";

vi.mock("../../../db/client", () => ({
    db: { select: vi.fn(), update: vi.fn() },
}));

function selectSingleRow(rows: any[]) {
    return {
        from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue(rows),
        }),
    };
    }

    function updateChain() {
    return {
        set: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue(undefined),
        }),
    };
}

describe("confirmTimetableEntry", () => {
    beforeEach(() => {
        vi.mocked(db.select).mockReset();
        vi.mocked(db.update).mockReset();
    });

    it("throws NOT_FOUND when the entry does not exist", async () => {
        vi.mocked(db.select).mockReturnValueOnce(selectSingleRow([]) as any);

        await expect(confirmTimetableEntry("user-1", "entry-missing")).rejects.toMatchObject({
        code: "NOT_FOUND",
        });
    });

    it("throws FORBIDDEN when the entry's timetable belongs to another user", async () => {
        vi.mocked(db.select)
        .mockReturnValueOnce(selectSingleRow([{ timetableId: "tt-1" }]) as any)
        .mockReturnValueOnce(selectSingleRow([{ userId: "someone-else" }]) as any);

        await expect(confirmTimetableEntry("user-1", "entry-1")).rejects.toMatchObject({
        code: "FORBIDDEN",
        });
    });

    it("marks the entry confirmed with no corrections when none are given", async () => {
        vi.mocked(db.select)
        .mockReturnValueOnce(selectSingleRow([{ timetableId: "tt-1" }]) as any)
        .mockReturnValueOnce(selectSingleRow([{ userId: "user-1" }]) as any);

        const update = updateChain();
        vi.mocked(db.update).mockReturnValueOnce(update as any);

        await confirmTimetableEntry("user-1", "entry-1");

        expect(update.set).toHaveBeenCalledWith({ confirmed: true });
    });

    it("applies corrections and marks confirmed in one update", async () => {
        vi.mocked(db.select)
        .mockReturnValueOnce(selectSingleRow([{ timetableId: "tt-1" }]) as any)
        .mockReturnValueOnce(selectSingleRow([{ userId: "user-1" }]) as any);

        const update = updateChain();
        vi.mocked(db.update).mockReturnValueOnce(update as any);

        await confirmTimetableEntry("user-1", "entry-1", { unitName: "Calculus II (corrected)" });

        expect(update.set).toHaveBeenCalledWith({
        unitName: "Calculus II (corrected)",
        confirmed: true,
        });
    });
});