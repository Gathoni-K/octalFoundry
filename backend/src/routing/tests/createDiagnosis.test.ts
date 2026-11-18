import { describe, it, expect, vi, beforeEach } from "vitest";
import { createDiagnosis } from "../../features/ai/conceptDiagnosis/createDiagnosis.js";
import { generateDiagnosis } from "../../features/ai/conceptDiagnosis/generateDiagnosis.js";
import { db } from "../../db/client.js";
import { AppError } from "../../middleware/errorHandler.js";

vi.mock("../../features/ai/conceptDiagnosis/generateDiagnosis.js", () => ({ generateDiagnosis: vi.fn() }));
vi.mock("../../db/client.js", () => ({
    db: { select: vi.fn(), insert: vi.fn() },
}));

function selectOnce(rows: any[]) {
    return {
        from: vi.fn().mockReturnValue({
        where: vi.fn().mockReturnValue({
            orderBy: vi.fn().mockResolvedValue(rows),
        }),
        }),
    };
}

function selectSingleRow(rows: any[]) {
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

describe("createDiagnosis", () => {
    beforeEach(() => {
        vi.mocked(generateDiagnosis).mockReset();
        vi.mocked(db.select).mockReset();
        vi.mocked(db.insert).mockReset();
});

    it("throws NOT_FOUND when the submission does not exist", async () => {
    vi.mocked(db.select).mockReturnValueOnce(selectSingleRow([]) as any);

    await expect(createDiagnosis("sub-missing", "attempt-1")).rejects.toMatchObject({
        code: "NOT_FOUND",
    });
    expect(generateDiagnosis).not.toHaveBeenCalled();
});

    it("throws MISMATCHED_ATTEMPT when the submission belongs to a different attempt", async () => {
    vi.mocked(db.select).mockReturnValueOnce(
    selectSingleRow([{ id: "sub-1", route: "needs_diagnosis", problemAttemptId: "attempt-OTHER" }]) as any
    );

    await expect(createDiagnosis("sub-1", "attempt-1")).rejects.toMatchObject({
    code: "MISMATCHED_ATTEMPT",
    });
});

    it("throws INVALID_ROUTE_FOR_DIAGNOSIS when the submission's route is not needs_diagnosis", async () => {
    vi.mocked(db.select).mockReturnValueOnce(
    selectSingleRow([{ id: "sub-1", route: "correct", problemAttemptId: "attempt-1" }]) as any
    );

    await expect(createDiagnosis("sub-1", "attempt-1")).rejects.toMatchObject({
        code: "INVALID_ROUTE_FOR_DIAGNOSIS",
    });
});

    it("throws NOT_FOUND when the problem attempt itself does not exist", async () => {
    vi.mocked(db.select)
        .mockReturnValueOnce(selectSingleRow([{ id: "sub-1", route: "needs_diagnosis", problemAttemptId: "attempt-1" }]) as any)
        .mockReturnValueOnce(selectSingleRow([]) as any);

    await expect(createDiagnosis("sub-1", "attempt-1")).rejects.toMatchObject({
    code: "NOT_FOUND",
    });
});

it("generates and stores a diagnosis with no prior diagnoses on the first attempt", async () => {
    vi.mocked(db.select)
        .mockReturnValueOnce(selectSingleRow([{ id: "sub-1", route: "needs_diagnosis", problemAttemptId: "attempt-1" }]) as any)
        .mockReturnValueOnce(selectSingleRow([{ problemStatement: "Solve for x" }]) as any)
        .mockReturnValueOnce(selectOnce([{ attemptNumber: 1, content: "x=3", route: "needs_diagnosis" }]) as any)
        .mockReturnValueOnce(selectOnce([]) as any);

        vi.mocked(generateDiagnosis).mockResolvedValueOnce({
        misconception: "Sign error when isolating x",
        confidence: "high",
        evidence: "Dropped the negative sign in step 2",
        });

        vi.mocked(db.insert).mockReturnValueOnce(
        insertChain([{
            id: "diag-1",
            misconception: "Sign error when isolating x",
            confidence: "high",
            evidence: "Dropped the negative sign in step 2",
        }]) as any
        );

        const result = await createDiagnosis("sub-1", "attempt-1");

        expect(result.diagnosisId).toBe("diag-1");
        expect(generateDiagnosis).toHaveBeenCalledWith(
        "Solve for x",
        [{ attemptNumber: 1, content: "x=3", route: "needs_diagnosis" }],
        []
        );
    });

    it("includes prior diagnoses in the call to generateDiagnosis on a later attempt", async () => {
        vi.mocked(db.select)
        .mockReturnValueOnce(selectSingleRow([{ id: "sub-3", route: "needs_diagnosis", problemAttemptId: "attempt-1" }]) as any)
        .mockReturnValueOnce(selectSingleRow([{ problemStatement: "Solve for x" }]) as any)
        .mockReturnValueOnce(selectOnce([
            { attemptNumber: 1, content: "x=3", route: "needs_diagnosis" },
            { attemptNumber: 2, content: "x=-3", route: "needs_diagnosis" },
        ]) as any)
        .mockReturnValueOnce(selectOnce([
            { misconception: "Sign error", confidence: "high", createdAt: new Date() },
        ]) as any);

        vi.mocked(generateDiagnosis).mockResolvedValueOnce({
        misconception: "Still making a sign error, now in a different step",
        confidence: "medium",
        evidence: "...",
        });

        vi.mocked(db.insert).mockReturnValueOnce(
        insertChain([{ id: "diag-2", misconception: "...", confidence: "medium", evidence: "..." }]) as any
        );

        await createDiagnosis("sub-3", "attempt-1");

        const callArgs = vi.mocked(generateDiagnosis).mock.calls[0];
        expect(callArgs[2]).toHaveLength(1);
    });

    it("propagates AIProviderError from generateDiagnosis without wrapping it", async () => {
        vi.mocked(db.select)
        .mockReturnValueOnce(selectSingleRow([{ id: "sub-1", route: "needs_diagnosis", problemAttemptId: "attempt-1" }]) as any)
        .mockReturnValueOnce(selectSingleRow([{ problemStatement: "Solve for x" }]) as any)
        .mockReturnValueOnce(selectOnce([]) as any)
        .mockReturnValueOnce(selectOnce([]) as any);

        vi.mocked(generateDiagnosis).mockRejectedValueOnce(
        new AppError("AI failed", 502, "AI_PROVIDER_ERROR")
        );

        await expect(createDiagnosis("sub-1", "attempt-1")).rejects.toMatchObject({
        code: "AI_PROVIDER_ERROR",
        });
        expect(db.insert).not.toHaveBeenCalled();
    });

    it("wraps a DB insert failure as DIAGNOSIS_STORAGE_ERROR", async () => {
        vi.mocked(db.select)
        .mockReturnValueOnce(selectSingleRow([{ id: "sub-1", route: "needs_diagnosis", problemAttemptId: "attempt-1" }]) as any)
        .mockReturnValueOnce(selectSingleRow([{ problemStatement: "Solve for x" }]) as any)
        .mockReturnValueOnce(selectOnce([]) as any)
        .mockReturnValueOnce(selectOnce([]) as any);

        vi.mocked(generateDiagnosis).mockResolvedValueOnce({
        misconception: "...", confidence: "high", evidence: "...",
        });

        vi.mocked(db.insert).mockReturnValueOnce({
        values: vi.fn().mockReturnValue({
            returning: vi.fn().mockRejectedValue(new Error("db down")),
        }),
        } as any);

        await expect(createDiagnosis("sub-1", "attempt-1")).rejects.toMatchObject({
        code: "DIAGNOSIS_STORAGE_ERROR",
        });
    });

    it("fetches milestone context and passes it to generateDiagnosis when milestoneId is set", async () => {
        vi.mocked(db.select)
            .mockReturnValueOnce(selectSingleRow([{ id: "sub-1", route: "needs_diagnosis", problemAttemptId: "attempt-1" }]) as any)
            .mockReturnValueOnce(selectSingleRow([{ problemStatement: "Solve 2x + 5 = 15", milestoneId: "milestone-1" }]) as any)
            .mockReturnValueOnce(selectSingleRow([{ title: "Linear Equations", description: "Solving single-variable linear equations" }]) as any)
            .mockReturnValueOnce(selectOnce([{ attemptNumber: 1, content: "2x = 20", route: "needs_diagnosis" }]) as any)
            .mockReturnValueOnce(selectOnce([]) as any);

        vi.mocked(generateDiagnosis).mockResolvedValueOnce({
            misconception: "Added 5 instead of subtracting",
            confidence: "high",
            evidence: "15 + 5 = 20 instead of 15 - 5 = 10",
        });

        vi.mocked(db.insert).mockReturnValueOnce(
            insertChain([{
                id: "diag-1",
                misconception: "Added 5 instead of subtracting",
                confidence: "high",
                evidence: "15 + 5 = 20 instead of 15 - 5 = 10",
            }]) as any
        );

        const result = await createDiagnosis("sub-1", "attempt-1");

        expect(result.diagnosisId).toBe("diag-1");
        expect(generateDiagnosis).toHaveBeenCalledWith(
            "Solve 2x + 5 = 15",
            [{ attemptNumber: 1, content: "2x = 20", route: "needs_diagnosis" }],
            [],
            { title: "Linear Equations", description: "Solving single-variable linear equations" }
        );
    });

    it("upserts studentMisconceptions when userId and milestoneId are present", async () => {
        vi.mocked(db.select)
            .mockReturnValueOnce(selectSingleRow([{ id: "sub-1", route: "needs_diagnosis", problemAttemptId: "attempt-1" }]) as any)
            .mockReturnValueOnce(selectSingleRow([{ userId: "user-123", problemStatement: "Solve 2x + 5 = 15", milestoneId: "milestone-1" }]) as any)
            .mockReturnValueOnce(selectSingleRow([{ title: "Linear Equations", description: "Solving single-variable linear equations" }]) as any)
            .mockReturnValueOnce(selectOnce([{ attemptNumber: 1, content: "2x = 20", route: "needs_diagnosis" }]) as any)
            .mockReturnValueOnce(selectOnce([]) as any);

        vi.mocked(generateDiagnosis).mockResolvedValueOnce({
            misconception: "Added 5 instead of subtracting",
            confidence: "high",
            evidence: "15 + 5 = 20 instead of 15 - 5 = 10",
        });

        const onConflictDoUpdateMock = vi.fn().mockResolvedValue([]);
        const studentMisconceptionInsertChain = {
            values: vi.fn().mockReturnValue({
                onConflictDoUpdate: onConflictDoUpdateMock,
            }),
        };

        vi.mocked(db.insert)
            .mockReturnValueOnce(
                insertChain([{
                    id: "diag-1",
                    misconception: "Added 5 instead of subtracting",
                    confidence: "high",
                    evidence: "15 + 5 = 20 instead of 15 - 5 = 10",
                }]) as any
            )
            .mockReturnValueOnce(studentMisconceptionInsertChain as any);

        const result = await createDiagnosis("sub-1", "attempt-1");

        expect(result.diagnosisId).toBe("diag-1");
        expect(db.insert).toHaveBeenCalledTimes(2);
        expect(studentMisconceptionInsertChain.values).toHaveBeenCalledWith(
            expect.objectContaining({
                userId: "user-123",
                milestoneId: "milestone-1",
                misconception: "Added 5 instead of subtracting",
                frequency: 1,
                status: "active",
            })
        );
        expect(onConflictDoUpdateMock).toHaveBeenCalled();
    });
});