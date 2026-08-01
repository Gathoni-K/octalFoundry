import { describe, it, expect, vi, beforeEach } from "vitest";
import { createTimetable } from "../../../features/ai/ocrGenerator/createTimetable.js";
import { extractTimetable } from "../../../features/ai/ocrGenerator/extractTimetable.js";
import { db } from "../../../db/client.js";
import { AppError } from "../../../middlewares/errorHandler.js";

vi.mock("../../../ai/ocrGenerator/extractTimetable", () => ({ extractTimetable: vi.fn() }));
vi.mock("../../../db/client", () => ({
    db: { insert: vi.fn(), update: vi.fn() },
}));

function insertChain(rows: any[]) {
    return {
        values: vi.fn().mockReturnValue({
        returning: vi.fn().mockResolvedValue(rows),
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

describe("createTimetable", () => {
    beforeEach(() => {
        vi.mocked(extractTimetable).mockReset();
        vi.mocked(db.insert).mockReset();
        vi.mocked(db.update).mockReset();
    });

    it("marks high-confidence entries as confirmed, others as unconfirmed", async () => {
        vi.mocked(db.insert)
        .mockReturnValueOnce(insertChain([{ id: "tt-1" }]) as any)
        .mockReturnValueOnce(insertChain([
            { id: "e1", confidence: "high", confirmed: true },
            { id: "e2", confidence: "medium", confirmed: false },
            { id: "e3", confidence: "low", confirmed: false },
        ]) as any);
        vi.mocked(db.update).mockReturnValueOnce(updateChain() as any);

        vi.mocked(extractTimetable).mockResolvedValueOnce({
        entries: [
            { dayOfWeek: "monday", startTime: "09:00", endTime: "11:00", unitName: "Calculus II", location: "B4", confidence: "high" },
            { dayOfWeek: "tuesday", startTime: "13:00", endTime: "15:00", unitName: "Linear Algebra", location: undefined, confidence: "medium" },
            { dayOfWeek: "wednesday", startTime: "10:00", endTime: "12:00", unitName: "Physics", location: undefined, confidence: "low" },
        ],
        });

        const result = await createTimetable("user-1", "https://example.com/image.jpg");

        expect(result.timetableId).toBe("tt-1");
        expect(result.entries).toEqual([
        { id: "e1", confidence: "high", confirmed: true },
        { id: "e2", confidence: "medium", confirmed: false },
        { id: "e3", confidence: "low", confirmed: false },
        ]);
    });

    it("marks the timetable as failed and rethrows when extraction fails", async () => {
        vi.mocked(db.insert).mockReturnValueOnce(insertChain([{ id: "tt-1" }]) as any);
        const failUpdate = updateChain();
        vi.mocked(db.update).mockReturnValueOnce(failUpdate as any);

        vi.mocked(extractTimetable).mockRejectedValueOnce(
        new AppError("AI could not extract a valid timetable structure", 502, "AI_PROVIDER_ERROR")
        );

        await expect(createTimetable("user-1", "https://example.com/image.jpg")).rejects.toMatchObject({
        code: "AI_PROVIDER_ERROR",
        });

        expect(failUpdate.set).toHaveBeenCalledWith(
        expect.objectContaining({ status: "failed" })
        );
    });

    it("wraps a DB insert failure (entries) as TIMETABLE_PROCESSING_ERROR", async () => {
        vi.mocked(db.insert)
        .mockReturnValueOnce(insertChain([{ id: "tt-1" }]) as any)
        .mockReturnValueOnce({
            values: vi.fn().mockReturnValue({
            returning: vi.fn().mockRejectedValue(new Error("db down")),
            }),
        } as any);
        vi.mocked(db.update).mockReturnValueOnce(updateChain() as any);

        vi.mocked(extractTimetable).mockResolvedValueOnce({
        entries: [{ dayOfWeek: "monday", startTime: "09:00", endTime: "11:00", unitName: "X", location: undefined, confidence: "high" }],
        });

        await expect(createTimetable("user-1", "https://example.com/image.jpg")).rejects.toMatchObject({
        code: "TIMETABLE_PROCESSING_ERROR",
        });
    });

    it("still throws the original error if marking as failed also fails", async () => {
        vi.mocked(db.insert).mockReturnValueOnce(insertChain([{ id: "tt-1" }]) as any);
        vi.mocked(db.update).mockReturnValueOnce({
        set: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
            catch: vi.fn(),
            }),
        }),
        } as any);

        vi.mocked(extractTimetable).mockRejectedValueOnce(
        new AppError("boom", 502, "AI_PROVIDER_ERROR")
        );

        await expect(createTimetable("user-1", "https://example.com/image.jpg")).rejects.toMatchObject({
        code: "AI_PROVIDER_ERROR",
        });
    });
});