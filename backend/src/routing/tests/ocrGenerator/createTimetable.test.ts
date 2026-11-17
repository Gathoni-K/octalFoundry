import { describe, it, expect, vi, beforeEach } from "vitest";
import { createTimetable } from "../../../features/ai/ocrGenerator/createTimetable.js";
import { extractTimetable } from "../../../features/ai/ocrGenerator/extractTimetable.js";
import { db } from "../../../db/client.js";
import { AppError } from "../../../middleware/errorHandler.js";
import { supabaseAdmin } from "../../../lib/supabaseAdmin.js";

vi.mock("../../../lib/supabaseAdmin.js", () => ({
    supabaseAdmin: {
        storage: {
            from: vi.fn(),
        },
    },
}));

vi.mock("../../../features/ai/ocrGenerator/extractTimetable", () => ({ extractTimetable: vi.fn() }));
vi.mock("../../../features/ai/ocrGenerator/resolveTimetableEntryRoadmap.js", () => ({
    resolveTimetableEntryRoadmap: vi.fn(),
}));

const mockTx = {
    insert: vi.fn(),
    select: vi.fn(),
    transaction: vi.fn(async (cb: any) => cb(mockTx)),
};

vi.mock("../../../db/client", () => ({
    db: {
        insert: vi.fn(),
        update: vi.fn(),
        transaction: vi.fn(async (cb: any) => cb(mockTx)),
    },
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
        vi.clearAllMocks();
        mockTx.transaction.mockImplementation(async (cb: any) => cb(mockTx));
        mockTx.select.mockReturnValue({
            from: vi.fn().mockReturnValue({
                where: vi.fn().mockResolvedValue([
                    { id: "u-1", name: "Calculus II" },
                    { id: "u-2", name: "Linear Algebra" },
                    { id: "u-3", name: "Physics" },
                ]),
            }),
        });
        mockTx.insert.mockReturnValue({
            values: vi.fn().mockReturnValue({
                returning: vi.fn().mockResolvedValue([]),
                onConflictDoNothing: vi.fn().mockResolvedValue(undefined),
            }),
        });
    });

    it("marks high-confidence entries as confirmed, others as unconfirmed", async () => {
        vi.mocked(supabaseAdmin.storage.from).mockReturnValue({
            createSignedUrl: vi.fn().mockResolvedValue({
                data: { signedUrl: "https://example.com/signed-url" },
                error: null,
            }),
        } as any);

        vi.mocked(db.insert).mockReturnValueOnce(insertChain([{ id: "tt-1" }]) as any);
        mockTx.insert.mockReturnValueOnce(insertChain([
            { id: "e1", dayOfWeek: "monday", startTime: "09:00", endTime: "11:00", unitName: "Calculus II", location: "B4", instructor: null, moduleType: "lecture", certainty: "high", confirmed: true },
            { id: "e2", dayOfWeek: "tuesday", startTime: "13:00", endTime: "15:00", unitName: "Linear Algebra", location: null, instructor: null, moduleType: "lecture", certainty: "medium", confirmed: false },
            { id: "e3", dayOfWeek: "wednesday", startTime: "10:00", endTime: "12:00", unitName: "Physics", location: null, instructor: null, moduleType: "lab", certainty: "low", confirmed: false },
        ]) as any);

        vi.mocked(db.update).mockReturnValue(updateChain() as any);

        vi.mocked(extractTimetable).mockResolvedValueOnce({
            entries: [
                { dayOfWeek: "monday", startTime: "09:00", endTime: "11:00", unitName: "Calculus II", location: "B4", instructor: null, moduleType: "lecture", certainty: "high" },
                { dayOfWeek: "tuesday", startTime: "13:00", endTime: "15:00", unitName: "Linear Algebra", location: null, instructor: null, moduleType: "lecture", certainty: "medium" },
                { dayOfWeek: "wednesday", startTime: "10:00", endTime: "12:00", unitName: "Physics", location: null, instructor: null, moduleType: "lecture", certainty: "low" },
            ],
        });

        const result = await createTimetable("user-1", "https://example.com/image.jpg");

        expect(result.entries).toEqual([
            { id: "e1", dayOfWeek: "monday", startTime: "09:00", endTime: "11:00", unitName: "Calculus II", location: "B4", instructor: null, moduleType: "lecture", certainty: "high", confirmed: true },
            { id: "e2", dayOfWeek: "tuesday", startTime: "13:00", endTime: "15:00", unitName: "Linear Algebra", location: null, instructor: null, moduleType: "lecture", certainty: "medium", confirmed: false },
            { id: "e3", dayOfWeek: "wednesday", startTime: "10:00", endTime: "12:00", unitName: "Physics", location: null, instructor: null, moduleType: "lab", certainty: "low", confirmed: false },
        ]);
    });

    it("forces reviewStatus to 'needs_review' when time is adjusted (before 07:00), keeping raw in originalValues", async () => {
        vi.mocked(supabaseAdmin.storage.from).mockReturnValue({
            createSignedUrl: vi.fn().mockResolvedValue({
                data: { signedUrl: "https://example.com/signed-url" },
                error: null,
            }),
        } as any);

        vi.mocked(db.insert).mockReturnValueOnce(insertChain([{ id: "tt-1" }]) as any);
        mockTx.insert.mockReturnValueOnce(insertChain([
            { id: "e1", dayOfWeek: "monday", startTime: "02:00", endTime: "04:00", unitName: "Calculus II", location: "B4", instructor: null, moduleType: "lecture", certainty: "high", confirmed: true },
        ]) as any);

        const insertedSessionsValues: any[] = [];
        mockTx.insert.mockImplementation((table: any) => {
            return {
                values: vi.fn().mockImplementation((val: any) => {
                    insertedSessionsValues.push(val);
                    return {
                        returning: vi.fn().mockResolvedValue([]),
                        onConflictDoNothing: vi.fn().mockResolvedValue(undefined),
                    };
                }),
            };
        });

        vi.mocked(db.update).mockReturnValue(updateChain() as any);

        vi.mocked(extractTimetable).mockResolvedValueOnce({
            entries: [
                { dayOfWeek: "monday", startTime: "02:00", endTime: "04:00", unitName: "Calculus II", location: "B4", instructor: null, moduleType: "lecture", certainty: "high" },
            ],
        });

        await createTimetable("user-1", "https://example.com/image.jpg");

        // The session insert should have resolved times to 14:00/16:00, reviewStatus = 'needs_review',
        // and originalValues preserving raw 02:00/04:00
        const sessionPayload = insertedSessionsValues.find((v) => Array.isArray(v) && v[0]?.reviewStatus)?.[0];
        expect(sessionPayload).toBeDefined();
        expect(sessionPayload.startTime).toBe("14:00");
        expect(sessionPayload.endTime).toBe("16:00");
        expect(sessionPayload.reviewStatus).toBe("needs_review"); // forced to needs_review despite certainty: high
        expect(sessionPayload.originalValues.start_time).toBe("02:00"); // raw preserved
        expect(sessionPayload.originalValues.end_time).toBe("04:00");   // raw preserved
    });

    it("skips invalid rows where end <= start after normalisation, logging [SessionsRowSkipped] with legacy entry id", async () => {
        const consoleWarnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

        vi.mocked(supabaseAdmin.storage.from).mockReturnValue({
            createSignedUrl: vi.fn().mockResolvedValue({
                data: { signedUrl: "https://example.com/signed-url" },
                error: null,
            }),
        } as any);

        vi.mocked(db.insert).mockReturnValueOnce(insertChain([{ id: "tt-1" }]) as any);
        mockTx.insert.mockReturnValueOnce(insertChain([
            { id: "e1-valid", dayOfWeek: "monday", startTime: "09:00", endTime: "11:00", unitName: "Calculus II", location: "B4", instructor: null, moduleType: "lecture", certainty: "high", confirmed: true },
            { id: "e2-bad", dayOfWeek: "tuesday", startTime: "23:59", endTime: "23:59", unitName: "Linear Algebra", location: null, instructor: null, moduleType: "lecture", certainty: "low", confirmed: false },
        ]) as any);

        const insertedSessionsValues: any[] = [];
        mockTx.insert.mockImplementation((_table: any) => {
            return {
                values: vi.fn().mockImplementation((val: any) => {
                    insertedSessionsValues.push(val);
                    return {
                        returning: vi.fn().mockResolvedValue([]),
                        onConflictDoNothing: vi.fn().mockResolvedValue(undefined),
                    };
                }),
            };
        });

        vi.mocked(db.update).mockReturnValue(updateChain() as any);

        vi.mocked(extractTimetable).mockResolvedValueOnce({
            entries: [
                { dayOfWeek: "monday", startTime: "09:00", endTime: "11:00", unitName: "Calculus II", location: "B4", instructor: null, moduleType: "lecture", certainty: "high" },
                { dayOfWeek: "tuesday", startTime: "23:59", endTime: "23:59", unitName: "Linear Algebra", location: null, instructor: null, moduleType: "lecture", certainty: "low" },
            ],
        });

        const result = await createTimetable("user-1", "https://example.com/image.jpg");

        expect(result.entries).toHaveLength(2); // legacy entries both created
        // Sessions insert only got the 1 valid row
        const sessionPayloads = insertedSessionsValues.find((v) => Array.isArray(v) && v[0]?.reviewStatus);
        expect(sessionPayloads).toHaveLength(1);
        expect(sessionPayloads[0].legacyEntryId).toBe("e1-valid");

        // The invalid row was logged with [SessionsRowSkipped] and e2-bad
        expect(consoleWarnSpy).toHaveBeenCalledWith(
            expect.stringContaining("[SessionsRowSkipped] Legacy entry e2-bad:")
        );

        consoleWarnSpy.mockRestore();
    });

    it("still creates timetable and logs [SessionsWriteFailed] with timetableId and userId when savepoint fails", async () => {
        const consoleWarnSpy = vi.spyOn(console, "warn").mockImplementation(() => {});

        vi.mocked(supabaseAdmin.storage.from).mockReturnValue({
            createSignedUrl: vi.fn().mockResolvedValue({
                data: { signedUrl: "https://example.com/signed-url" },
                error: null,
            }),
        } as any);

        vi.mocked(db.insert).mockReturnValueOnce(insertChain([{ id: "tt-123" }]) as any);
        mockTx.insert.mockReturnValueOnce(insertChain([
            { id: "e1", dayOfWeek: "monday", startTime: "09:00", endTime: "11:00", unitName: "Calculus II", location: "B4", instructor: null, moduleType: "lecture", certainty: "high", confirmed: true },
        ]) as any);

        // Subtransaction / savepoint throws an error (e.g. table does not exist or constraint error)
        mockTx.transaction.mockRejectedValueOnce(new Error("relation 'units' does not exist"));

        const timetableStatusUpdate = updateChain();
        vi.mocked(db.update).mockReturnValue(timetableStatusUpdate as any);

        vi.mocked(extractTimetable).mockResolvedValueOnce({
            entries: [
                { dayOfWeek: "monday", startTime: "09:00", endTime: "11:00", unitName: "Calculus II", location: "B4", instructor: null, moduleType: "lecture", certainty: "high" },
            ],
        });

        // Must still succeed without failing the upload
        const result = await createTimetable("user-456", "https://example.com/image.jpg");

        expect(result.timetableId).toBe("tt-123");
        expect(result.entries).toHaveLength(1);
        expect(result.entries[0].id).toBe("e1");
        expect(timetableStatusUpdate.set).toHaveBeenCalledWith(
            expect.objectContaining({ status: "active" })
        );

        expect(consoleWarnSpy).toHaveBeenCalledWith(
            expect.stringContaining("[SessionsWriteFailed] Timetable tt-123 for user user-456:"),
            expect.stringContaining("relation 'units' does not exist")
        );

        consoleWarnSpy.mockRestore();
    });

    it("marks the timetable as failed and rethrows when extraction fails", async () => {
        vi.mocked(supabaseAdmin.storage.from).mockReturnValue({
            createSignedUrl: vi.fn().mockResolvedValue({
                data: { signedUrl: "https://example.com/signed-url" },
                error: null,
            }),
        } as any);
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
        vi.mocked(supabaseAdmin.storage.from).mockReturnValue({
            createSignedUrl: vi.fn().mockResolvedValue({
                data: { signedUrl: "https://example.com/signed-url" },
                error: null,
            }),
        } as any);
        vi.mocked(db.insert).mockReturnValueOnce(insertChain([{ id: "tt-1" }]) as any);
        mockTx.insert.mockReturnValueOnce({
            values: vi.fn().mockReturnValue({
                returning: vi.fn().mockRejectedValue(new Error("db down")),
            }),
        } as any);
        vi.mocked(db.update).mockReturnValueOnce(updateChain() as any);

        vi.mocked(extractTimetable).mockResolvedValueOnce({
            entries: [{ dayOfWeek: "monday", startTime: "09:00", endTime: "11:00", unitName: "X", location: null, instructor: null, moduleType: "lecture", certainty: "high" }],
        });

        await expect(createTimetable("user-1", "https://example.com/image.jpg")).rejects.toMatchObject({
            code: "TIMETABLE_PROCESSING_ERROR",
        });
    });

    it("still throws the original error if marking as failed also fails", async () => {
        vi.mocked(supabaseAdmin.storage.from).mockReturnValue({
            createSignedUrl: vi.fn().mockResolvedValue({
                data: { signedUrl: "https://example.com/signed-url" },
                error: null,
            }),
        } as any);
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
