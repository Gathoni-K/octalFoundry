/**
 * Unit tests for confirmTimetableEntry.ts (updated for user_edited column,
 * sequential post-commit legacy sync & roadmap resolution, and ownership check).
 *
 * withUserAuth is mocked to run its callback synchronously.
 * db (the client used for post-commit legacy sync) is mocked separately.
 * No real database connection required.
 *
 * NOTE: These tests mock the database and do not verify the SQL, RLS, or migration.
 * Those are verified only by the branch run.
 */

import { describe, it, expect, vi, beforeEach } from "vitest";

// ─── Hoisted Mocks ───────────────────────────────────────────────────────────

const { mockExecute, mockSelect, mockDbUpdate, mockLegacyUpdate, mockResolve } = vi.hoisted(() => {
    const mockLegacyUpdate = { set: vi.fn() };
    const mockDbUpdate = vi.fn(() => mockLegacyUpdate);
    mockLegacyUpdate.set.mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) });
    return {
        mockExecute: vi.fn(),
        mockSelect: vi.fn(),
        mockDbUpdate,
        mockLegacyUpdate,
        mockResolve: vi.fn().mockResolvedValue(undefined),
    };
});

// ─── Mock withUserAuth ───────────────────────────────────────────────────────

vi.mock("../../../db/withUserAuth.js", () => ({
    withUserAuth: vi.fn(async (_userId: string, cb: (tx: any) => any) => {
        return cb({ execute: mockExecute, select: mockSelect });
    }),
}));

// ─── Mock db (client used for post-commit legacy writes) ──────────────────────

vi.mock("../../../db/client.js", () => ({
    db: { update: mockDbUpdate },
}));

// ─── Mock schema ─────────────────────────────────────────────────────────────

vi.mock("../../../db/schema/index.js", () => ({
    timetableSessions: { id: "id", userId: "userId", legacyEntryId: "legacy_entry_id" },
    timetableEntries:  { id: "id", timetableId: "timetable_id" },
    timetables:        { id: "id", userId: "user_id" },
}));

// ─── Mock roadmap resolution ─────────────────────────────────────────────────

vi.mock("../../../features/ai/ocrGenerator/resolveTimetableEntryRoadmap.js", () => ({
    resolveTimetableEntryRoadmap: mockResolve,
}));

import { confirmTimetableEntry } from "../../../features/ai/ocrGenerator/confirmTimetableEntry.js";

const VALID_SESSION_ID = "123e4567-e89b-12d3-a456-426614174000";
const VALID_LEGACY_ID  = "223e4567-e89b-12d3-a456-426614174001";
const USER_ID          = "user-uuid-1234";

function setupSelectReturning(rows: any[]) {
    mockSelect.mockReturnValue({
        from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(rows) }),
    });
}

describe("confirmTimetableEntry", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockExecute.mockResolvedValue([]);
        mockLegacyUpdate.set.mockReturnValue({
            where: vi.fn().mockResolvedValue(undefined),
        });
        mockResolve.mockResolvedValue(undefined);
    });

    it("throws NOT_FOUND when no session matches the id", async () => {
        setupSelectReturning([]);

        await expect(confirmTimetableEntry(USER_ID, VALID_SESSION_ID))
            .rejects.toMatchObject({ code: "NOT_FOUND" });
    });

    it("calls confirm_sessions (but not apply_session_change) when no corrections given", async () => {
        setupSelectReturning([{ id: VALID_SESSION_ID, legacyEntryId: VALID_LEGACY_ID }]);

        await confirmTimetableEntry(USER_ID, VALID_SESSION_ID);

        const executeCalls = (mockExecute.mock.calls as any[][]).map(([q]) => JSON.stringify(q));
        expect(executeCalls.some((s) => s.includes("apply_session_change"))).toBe(false);
        expect(executeCalls.some((s) => s.includes("confirm_sessions"))).toBe(true);
    });

    it("calls apply_session_change before confirm_sessions when corrections provided", async () => {
        setupSelectReturning([{ id: VALID_SESSION_ID, legacyEntryId: VALID_LEGACY_ID }]);

        await confirmTimetableEntry(USER_ID, VALID_SESSION_ID, { unitName: "New Name" });

        const executeCalls = (mockExecute.mock.calls as any[][]).map(([q]) => JSON.stringify(q));
        expect(executeCalls.some((s) => s.includes("apply_session_change"))).toBe(true);
        expect(executeCalls.some((s) => s.includes("confirm_sessions"))).toBe(true);
    });

    it("triggers legacy sync via db.update AFTER transaction with ownership check, category, and instructor", async () => {
        setupSelectReturning([{ id: VALID_SESSION_ID, legacyEntryId: VALID_LEGACY_ID }]);

        await confirmTimetableEntry(USER_ID, VALID_SESSION_ID, {
            unitName: "Algorithms",
            category: "tutorial",
            instructor: "Dr. Grace",
            location: "Room 101",
        });

        expect(mockDbUpdate).toHaveBeenCalled();
        expect(mockLegacyUpdate.set).toHaveBeenCalledWith(
            expect.objectContaining({
                confirmed: true,
                unitName: "Algorithms",
                moduleType: "tutorial",
                instructor: "Dr. Grace",
                location: "Room 101",
            })
        );
        expect(mockResolve).toHaveBeenCalledWith(USER_ID, VALID_LEGACY_ID);
    });

    it("awaits legacy sync before calling roadmap resolution sequentially", async () => {
        setupSelectReturning([{ id: VALID_SESSION_ID, legacyEntryId: VALID_LEGACY_ID }]);

        const callOrder: string[] = [];
        mockLegacyUpdate.set.mockReturnValue({
            where: vi.fn().mockImplementation(async () => {
                callOrder.push("legacy_update");
            }),
        });
        mockResolve.mockImplementation(async () => {
            callOrder.push("roadmap_resolve");
        });

        await confirmTimetableEntry(USER_ID, VALID_SESSION_ID, { unitName: "Updated Name" });

        expect(callOrder).toEqual(["legacy_update", "roadmap_resolve"]);
    });

    it("skips legacy sync and roadmap when legacyEntryId is null (manual session)", async () => {
        setupSelectReturning([{ id: VALID_SESSION_ID, legacyEntryId: null }]);

        await confirmTimetableEntry(USER_ID, VALID_SESSION_ID);

        expect(mockDbUpdate).not.toHaveBeenCalled();
        expect(mockResolve).not.toHaveBeenCalled();
    });

    it("catches legacy sync failure without throwing or aborting", async () => {
        setupSelectReturning([{ id: VALID_SESSION_ID, legacyEntryId: VALID_LEGACY_ID }]);
        mockLegacyUpdate.set.mockReturnValue({
            where: vi.fn().mockRejectedValue(new Error("DB legacy write failed")),
        });

        await expect(confirmTimetableEntry(USER_ID, VALID_SESSION_ID)).resolves.toBeUndefined();
        // Roadmap resolution still attempts to run
        expect(mockResolve).toHaveBeenCalledWith(USER_ID, VALID_LEGACY_ID);
    });

    it("catches roadmap resolution failure without throwing", async () => {
        setupSelectReturning([{ id: VALID_SESSION_ID, legacyEntryId: VALID_LEGACY_ID }]);
        mockResolve.mockRejectedValue(new Error("Roadmap service down"));

        await expect(confirmTimetableEntry(USER_ID, VALID_SESSION_ID)).resolves.toBeUndefined();
    });

    it("resolves when id is a legacy entry id (not a session id)", async () => {
        setupSelectReturning([{ id: VALID_SESSION_ID, legacyEntryId: VALID_LEGACY_ID }]);

        await expect(
            confirmTimetableEntry(USER_ID, VALID_LEGACY_ID)
        ).resolves.toBeUndefined();
    });
});
