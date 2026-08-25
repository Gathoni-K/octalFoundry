import { describe, it, expect, vi, beforeEach } from "vitest";
import { createMathReview } from "../../../features/ai/hintGeneration/createMathReview.js";
import { generateMathReview } from "../../../features/ai/hintGeneration/generateMathReview.js";
import { checkMathReviewTone } from "../../../features/ai/hintGeneration/toneGuardrail.js";
import { db } from "../../../db/client.js";
import { AppError } from "../../../middleware/errorHandler.js";

vi.mock("../../../features/ai/hintGeneration/generateMathReview.js", () => ({
    generateMathReview: vi.fn(),
}));
vi.mock("../../../features/ai/hintGeneration/toneGuardrail.js", () => ({
    checkMathReviewTone: vi.fn(),
}));
vi.mock("../../../db/client.js", () => ({
    db: { select: vi.fn(), insert: vi.fn() },
}));

function selectSingleRow(rows: any[]) {
    return {
        from: vi.fn().mockReturnValue({
            where: vi.fn().mockResolvedValue(rows),
        }),
    };
}

function selectWithOrder(rows: any[]) {
    return {
        from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
                orderBy: vi.fn().mockResolvedValue(rows),
            }),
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

const SUBMISSION_MATH_CORRECT = {
    id: "sub-m1",
    submissionType: "math",
    route: "correct",
};

const STEPS = [
    { stepNumber: 1, content: "Let x = 5" },
    { stepNumber: 2, content: "x^2 = 25" },
];

const GENERATED_COMMENTS = [
    { stepNumber: 1, comment: "What would happen if x were negative here?" },
];

const INSERTED_ROWS = [
    {
        id: "rc-m1",
        submissionId: "sub-m1",
        lineNumber: null,
        stepNumber: 1,
        comment: "What would happen if x were negative here?",
        createdAt: new Date(),
    },
];

describe("createMathReview", () => {
    beforeEach(() => {
        vi.mocked(db.select).mockReset();
        vi.mocked(db.insert).mockReset();
        vi.mocked(generateMathReview).mockReset();
        vi.mocked(checkMathReviewTone).mockReset();
    });

    it("generates, passes guardrail, inserts, and returns math review comment rows", async () => {
        vi.mocked(db.select)
            .mockReturnValueOnce(selectSingleRow([SUBMISSION_MATH_CORRECT]) as any)
            .mockReturnValueOnce(selectWithOrder(STEPS) as any);
        vi.mocked(generateMathReview).mockResolvedValueOnce({ comments: GENERATED_COMMENTS });
        vi.mocked(checkMathReviewTone).mockResolvedValueOnce({ passed: true, reason: "All good." });
        vi.mocked(db.insert).mockReturnValueOnce(insertChain(INSERTED_ROWS) as any);

        const result = await createMathReview("sub-m1");

        expect(result).toHaveLength(1);
        expect(result[0].stepNumber).toBe(1);
        expect(result[0].lineNumber).toBeNull();
        expect(db.insert).toHaveBeenCalledOnce();
    });

    it("returns [] without inserting when generateMathReview returns no comments", async () => {
        vi.mocked(db.select)
            .mockReturnValueOnce(selectSingleRow([SUBMISSION_MATH_CORRECT]) as any)
            .mockReturnValueOnce(selectWithOrder(STEPS) as any);
        vi.mocked(generateMathReview).mockResolvedValueOnce({ comments: [] });
        vi.mocked(checkMathReviewTone).mockResolvedValueOnce({ passed: true, reason: "Nothing to evaluate." });

        const result = await createMathReview("sub-m1");

        expect(result).toHaveLength(0);
        expect(db.insert).not.toHaveBeenCalled();
    });

    it("propagates AIProviderError from generateMathReview without wrapping it", async () => {
        vi.mocked(db.select)
            .mockReturnValueOnce(selectSingleRow([SUBMISSION_MATH_CORRECT]) as any)
            .mockReturnValueOnce(selectWithOrder(STEPS) as any);
        vi.mocked(generateMathReview).mockRejectedValueOnce(
            new AppError("AI failed", 502, "AI_PROVIDER_ERROR")
        );

        await expect(createMathReview("sub-m1")).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR",
        });
        expect(db.insert).not.toHaveBeenCalled();
    });

    it("propagates AIProviderError from checkMathReviewTone without wrapping it", async () => {
        vi.mocked(db.select)
            .mockReturnValueOnce(selectSingleRow([SUBMISSION_MATH_CORRECT]) as any)
            .mockReturnValueOnce(selectWithOrder(STEPS) as any);
        vi.mocked(generateMathReview).mockResolvedValueOnce({ comments: GENERATED_COMMENTS });
        vi.mocked(checkMathReviewTone).mockRejectedValueOnce(
            new AppError("guardrail AI failed", 502, "AI_PROVIDER_ERROR")
        );

        await expect(createMathReview("sub-m1")).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR",
        });
        expect(db.insert).not.toHaveBeenCalled();
    });

    it("returns [] without inserting when the tone guardrail fails", async () => {
        vi.mocked(db.select)
            .mockReturnValueOnce(selectSingleRow([SUBMISSION_MATH_CORRECT]) as any)
            .mockReturnValueOnce(selectWithOrder(STEPS) as any);
        vi.mocked(generateMathReview).mockResolvedValueOnce({ comments: GENERATED_COMMENTS });
        vi.mocked(checkMathReviewTone).mockResolvedValueOnce({
            passed: false,
            reason: "Comment on step 1 is judgmental.",
        });

        const result = await createMathReview("sub-m1");

        expect(result).toHaveLength(0);
        expect(db.insert).not.toHaveBeenCalled();
    });

    it("proceeds through the full path when the tone guardrail passes cleanly", async () => {
        vi.mocked(db.select)
            .mockReturnValueOnce(selectSingleRow([SUBMISSION_MATH_CORRECT]) as any)
            .mockReturnValueOnce(selectWithOrder(STEPS) as any);
        vi.mocked(generateMathReview).mockResolvedValueOnce({ comments: GENERATED_COMMENTS });
        vi.mocked(checkMathReviewTone).mockResolvedValueOnce({ passed: true, reason: "Tone is supportive." });
        vi.mocked(db.insert).mockReturnValueOnce(insertChain(INSERTED_ROWS) as any);

        const result = await createMathReview("sub-m1");

        expect(result).toHaveLength(1);
        expect(db.insert).toHaveBeenCalledOnce();
    });

    it("throws NOT_FOUND when the submission does not exist", async () => {
        vi.mocked(db.select).mockReturnValueOnce(selectSingleRow([]) as any);

        await expect(createMathReview("sub-missing")).rejects.toMatchObject({
            code: "NOT_FOUND",
        });
        expect(generateMathReview).not.toHaveBeenCalled();
    });

    it("throws INVALID_SUBMISSION_TYPE for a code submission", async () => {
        vi.mocked(db.select).mockReturnValueOnce(
            selectSingleRow([{ ...SUBMISSION_MATH_CORRECT, submissionType: "code" }]) as any
        );

        await expect(createMathReview("sub-m1")).rejects.toMatchObject({
            code: "INVALID_SUBMISSION_TYPE",
        });
        expect(generateMathReview).not.toHaveBeenCalled();
    });

    it("throws INVALID_ROUTE_FOR_REVIEW for route=runtime_error (code-specific route, ineligible for math)", async () => {
        vi.mocked(db.select).mockReturnValueOnce(
            selectSingleRow([{ ...SUBMISSION_MATH_CORRECT, route: "runtime_error" }]) as any
        );

        await expect(createMathReview("sub-m1")).rejects.toMatchObject({
            code: "INVALID_ROUTE_FOR_REVIEW",
        });
        expect(generateMathReview).not.toHaveBeenCalled();
    });

    it("throws INVALID_ROUTE_FOR_REVIEW for route=syntax_error", async () => {
        vi.mocked(db.select).mockReturnValueOnce(
            selectSingleRow([{ ...SUBMISSION_MATH_CORRECT, route: "syntax_error" }]) as any
        );

        await expect(createMathReview("sub-m1")).rejects.toMatchObject({
            code: "INVALID_ROUTE_FOR_REVIEW",
        });
        expect(generateMathReview).not.toHaveBeenCalled();
    });

    it("throws INVALID_ROUTE_FOR_REVIEW for route=unparseable", async () => {
        vi.mocked(db.select).mockReturnValueOnce(
            selectSingleRow([{ ...SUBMISSION_MATH_CORRECT, route: "unparseable" }]) as any
        );

        await expect(createMathReview("sub-m1")).rejects.toMatchObject({
            code: "INVALID_ROUTE_FOR_REVIEW",
        });
        expect(generateMathReview).not.toHaveBeenCalled();
    });

    it("accepts route=needs_diagnosis and proceeds to generation", async () => {
        vi.mocked(db.select)
            .mockReturnValueOnce(
                selectSingleRow([{ ...SUBMISSION_MATH_CORRECT, route: "needs_diagnosis" }]) as any
            )
            .mockReturnValueOnce(selectWithOrder(STEPS) as any);
        vi.mocked(generateMathReview).mockResolvedValueOnce({ comments: [] });
        vi.mocked(checkMathReviewTone).mockResolvedValueOnce({ passed: true, reason: "ok" });

        await expect(createMathReview("sub-m1")).resolves.toEqual([]);
        expect(generateMathReview).toHaveBeenCalledOnce();
    });

    it("throws REVIEW_MISSING_STEPS when no steps are found for the submission", async () => {
        vi.mocked(db.select)
            .mockReturnValueOnce(selectSingleRow([SUBMISSION_MATH_CORRECT]) as any)
            .mockReturnValueOnce(selectWithOrder([]) as any);

        await expect(createMathReview("sub-m1")).rejects.toMatchObject({
            code: "REVIEW_MISSING_STEPS",
        });
        expect(generateMathReview).not.toHaveBeenCalled();
    });

    it("wraps a DB insert failure as REVIEW_STORAGE_ERROR", async () => {
        vi.mocked(db.select)
            .mockReturnValueOnce(selectSingleRow([SUBMISSION_MATH_CORRECT]) as any)
            .mockReturnValueOnce(selectWithOrder(STEPS) as any);
        vi.mocked(generateMathReview).mockResolvedValueOnce({ comments: GENERATED_COMMENTS });
        vi.mocked(checkMathReviewTone).mockResolvedValueOnce({ passed: true, reason: "ok" });
        vi.mocked(db.insert).mockReturnValueOnce({
            values: vi.fn().mockReturnValue({
                returning: vi.fn().mockRejectedValue(new Error("db down")),
            }),
        } as any);

        await expect(createMathReview("sub-m1")).rejects.toMatchObject({
            code: "REVIEW_STORAGE_ERROR",
        });
    });
});
