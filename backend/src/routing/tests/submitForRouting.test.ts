import { describe, it, expect, vi, beforeEach } from "vitest";
import { submitForRouting } from "../submitForRouting.js";
import { classifySubmission } from "../classifySubmission.js";
import { processMathSubmission } from "../../features/ai/mathOcr/processMathSubmission.js";
import { db } from "../../db/client.js";

vi.mock("../classifySubmission", () => ({ classifySubmission: vi.fn() }));
vi.mock("../../features/ai/mathOcr/processMathSubmission", () => ({ processMathSubmission: vi.fn() }));
vi.mock("../../db/client", () => ({
    db: { transaction: vi.fn(), insert: vi.fn(), update: vi.fn() },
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
    return { from: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(rows) }) };
}

function insertChain(rows: any[]) {
    return { values: vi.fn().mockReturnValue({ returning: vi.fn().mockResolvedValue(rows) }) };
}

function updateChain() {
    return { set: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }) };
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
        vi.mocked(processMathSubmission).mockReset();
        vi.mocked(db.transaction).mockReset();
        vi.mocked(db.update).mockReset();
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

    it("accepts a code submission without optional problem metadata", async () => {
        vi.mocked(classifySubmission).mockResolvedValueOnce("correct");

        const tx = buildTx({
            existingAttempt: [],
            newAttempt: [{ id: "attempt-optional" }],
            existingCount: 0,
            newSubmission: [{ id: "sub-optional", route: "correct" }],
        });
        vi.mocked(db.transaction).mockImplementationOnce(async (cb: any) => cb(tx));

        const result = await submitForRouting({
            userId: "user-1",
            submissionType: "code",
            content: "console.log()",
            language: "javascript",
        });

        expect(result.submissionId).toBe("sub-optional");
        expect(classifySubmission).toHaveBeenCalledWith({
            submissionType: "code",
            content: "console.log()",
            expectedAnswer: "",
            language: "javascript",
        });
    });

    it("processes math submission via two phases and sets final route", async () => {
        vi.mocked(processMathSubmission).mockResolvedValueOnce([{ stepNumber: 1, content: "4", confidence: "high", id: "s1", submissionId: "sub-2", confirmed: true }] as any);
        vi.mocked(classifySubmission).mockResolvedValueOnce("correct");
        vi.mocked(db.update).mockReturnValue(updateChain() as any);

        const tx = buildTx({
            existingAttempt: [],
            newAttempt: [{ id: "attempt-2" }],
            existingCount: 0,
            newSubmission: [{ id: "sub-2", route: "processing" }],
        });
        vi.mocked(db.transaction).mockImplementationOnce(async (cb: any) => cb(tx));

        const result = await submitForRouting({
            userId: "user-1",
            submissionType: "math",
            milestoneId: "123e4567-e89b-12d3-a456-426614174000",
            problemStatement: "Solve for x",
            sourceImagePath: "user-1/test.jpg",
            expectedAnswer: "4",
        });

        expect(result.route).toBe("correct");
        expect(processMathSubmission).toHaveBeenCalledWith("sub-2", "user-1/test.jpg");
        expect(db.update).toHaveBeenCalledTimes(3);
    });

    it("leaves math submission as unparseable if AI processing throws", async () => {
        vi.mocked(processMathSubmission).mockRejectedValueOnce(new Error("AI dead"));

        const tx = buildTx({
            existingAttempt: [],
            newAttempt: [{ id: "attempt-2" }],
            existingCount: 0,
            newSubmission: [{ id: "sub-2", route: "processing" }],
        });
        vi.mocked(db.transaction).mockImplementationOnce(async (cb: any) => cb(tx));

        await expect(
            submitForRouting({
                userId: "user-1",
                submissionType: "math",
                milestoneId: "123e4567-e89b-12d3-a456-426614174000",
                problemStatement: "Solve",
                sourceImagePath: "user-1/test.jpg",
                expectedAnswer: "4",
            })
        ).rejects.toThrow("AI dead");

        expect(classifySubmission).not.toHaveBeenCalled();
    });

    it("wraps a transaction failure as SUBMISSION_STORAGE_ERROR", async () => {
        vi.mocked(db.transaction).mockRejectedValueOnce(new Error("db down"));

        await expect(
            submitForRouting({
                userId: "user-1",
                submissionType: "math",
                milestoneId: "123e4567-e89b-12d3-a456-426614174000",
                problemStatement: "Solve for x",
                sourceImagePath: "user-1/test.jpg",
                expectedAnswer: "4",
            })
        ).rejects.toMatchObject({ code: "SUBMISSION_STORAGE_ERROR" });
    });
});
