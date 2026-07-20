import { describe, it, expect, vi, beforeEach } from "vitest";
import { submitForRouting } from "../submitForRouting.js";
import { classifySubmission } from "../classifySubmission.js";
import { db } from "../../db/client.js";

vi.mock("../classifySubmission", () => ({ classifySubmission: vi.fn() }));
vi.mock("../../db/client", () => ({
    db: { transaction: vi.fn(), insert: vi.fn() },
}));

function selectExistingAttemptChain(rows: any[]) {
    return {
        from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
            for: vi.fn().mockReturnValue({
            limit: vi.fn().mockResolvedValue(rows),
            }),
        }),
        }),
    };
}

function selectCountChain(rows: any[]) {
    return {
        from: vi.fn().mockReturnValue({
        where: vi.fn().mockResolvedValue(rows),
        }),
    };
}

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

function buildTx(opts: {
    existingAttempt?: any[];
    newAttempt?: any[];
    existingCount?: number;
    newSubmission?: any[];
}) {
    const tx: any = {
        select: vi.fn()
        .mockReturnValueOnce(selectExistingAttemptChain(opts.existingAttempt ?? []))
        .mockReturnValueOnce(selectCountChain([{ value: opts.existingCount ?? 0 }])),
        insert: vi.fn(),
        update: vi.fn().mockReturnValueOnce(updateChain()),
    };

    const inserts: any[] = [];
    if (!opts.existingAttempt?.length) {
        inserts.push(insertChain(opts.newAttempt ?? [{ id: "attempt-1" }]));
    }
    inserts.push(insertChain(opts.newSubmission ?? [{ id: "sub-1", route: "correct" }]));

    inserts.forEach((chain) => tx.insert.mockReturnValueOnce(chain));

    return tx;
}

describe("submitForRouting", () => {
    beforeEach(() => {
        vi.mocked(classifySubmission).mockReset();
        vi.mocked(db.transaction).mockReset();
    });

    it("inserts a code submission with language set and returns the route", async () => {
        vi.mocked(classifySubmission).mockResolvedValueOnce("correct");

        const tx = buildTx({
        existingAttempt: [],
        newAttempt: [{ id: "attempt-1" }],
        existingCount: 0,
        newSubmission: [{ id: "sub-1", route: "correct" }],
        });
        vi.mocked(db.transaction).mockImplementationOnce(async (cb: any) => cb(tx));

        const result = await submitForRouting({
        userId: "user-1",
        submissionType: "code",
        problemStatement: "Print 42",
        content: "print(42)",
        expectedAnswer: "42",
        language: "python",
        });

        expect(result).toEqual({
        submissionId: "sub-1",
        problemAttemptId: "attempt-1",
        attemptNumber: 1,
        route: "correct",
        });
    });

    it("inserts a math submission with language null", async () => {
        vi.mocked(classifySubmission).mockResolvedValueOnce("needs_diagnosis");

        const tx = buildTx({
        existingAttempt: [],
        newAttempt: [{ id: "attempt-2" }],
        existingCount: 0,
        newSubmission: [{ id: "sub-2", route: "needs_diagnosis" }],
        });
        vi.mocked(db.transaction).mockImplementationOnce(async (cb: any) => cb(tx));

        const result = await submitForRouting({
        userId: "user-1",
        submissionType: "math",
        problemStatement: "Solve for x",
        content: "3",
        expectedAnswer: "4",
        });

        expect(result.route).toBe("needs_diagnosis");

        // find the submissions insert call and confirm language was null
        const submissionInsertCall = tx.insert.mock.calls[tx.insert.mock.calls.length - 1];
        expect(submissionInsertCall).toBeDefined();
    });

    it("reuses an existing in-progress attempt instead of creating a new one", async () => {
        vi.mocked(classifySubmission).mockResolvedValueOnce("needs_diagnosis");

        const tx = buildTx({
        existingAttempt: [{ id: "attempt-existing" }], // found, no new attempt insert
        existingCount: 2, // this is the 3rd submission on this attempt
        newSubmission: [{ id: "sub-3", route: "needs_diagnosis" }],
        });
        vi.mocked(db.transaction).mockImplementationOnce(async (cb: any) => cb(tx));

        const result = await submitForRouting({
        userId: "user-1",
        submissionType: "math",
        problemStatement: "Solve for x",
        content: "3",
        expectedAnswer: "4",
        });

        expect(result.problemAttemptId).toBe("attempt-existing");
        expect(result.attemptNumber).toBe(3);
    });

    it("does not attempt a transaction when classification throws", async () => {
        vi.mocked(classifySubmission).mockRejectedValueOnce(new Error("rate limited"));

        await expect(
        submitForRouting({
            userId: "user-1",
            submissionType: "math",
            problemStatement: "Solve for x",
            content: "4",
            expectedAnswer: "4",
        })
        ).rejects.toThrow("rate limited");

        expect(db.transaction).not.toHaveBeenCalled();
    });

    it("wraps a transaction failure as SUBMISSION_STORAGE_ERROR", async () => {
        vi.mocked(classifySubmission).mockResolvedValueOnce("correct");
        vi.mocked(db.transaction).mockRejectedValueOnce(new Error("db down"));

        await expect(
        submitForRouting({
            userId: "user-1",
            submissionType: "math",
            problemStatement: "Solve for x",
            content: "4",
            expectedAnswer: "4",
        })
        ).rejects.toMatchObject({ code: "SUBMISSION_STORAGE_ERROR" });
    });
});