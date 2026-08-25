import { describe, it, expect, vi, beforeEach } from "vitest";
import { createCodeReview } from "../../../features/ai/hintGeneration/createCodeReview.js";
import { generateCodeReview } from "../../../features/ai/hintGeneration/generateCodeReview.js";
import { checkReviewTone } from "../../../features/ai/hintGeneration/toneGuardrail.js";
import { db } from "../../../db/client.js";
import { AppError } from "../../../middleware/errorHandler.js";

vi.mock("../../../features/ai/hintGeneration/generateCodeReview.js", () => ({
    generateCodeReview: vi.fn(),
}));
vi.mock("../../../features/ai/hintGeneration/toneGuardrail.js", () => ({
    checkReviewTone: vi.fn(),
}));
vi.mock("../../../db/client.js", () => ({
    db: { select: vi.fn(), insert: vi.fn() },
}));

// ── Builder helpers ───────────────────────────────────────────────────────────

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

// ── Shared fixture ────────────────────────────────────────────────────────────

const SUBMISSION_CORRECT = {
    id: "sub-1",
    content: "function add(a, b) { return a + b; }",
    submissionType: "code",
    language: "javascript",
    route: "correct",
};

const GENERATED_COMMENTS = [
    { lineNumber: 1, comment: "What happens when a or b is not a number?" },
];

const INSERTED_ROWS = [
    {
        id: "rc-1",
        submissionId: "sub-1",
        lineNumber: 1,
        stepNumber: null,
        comment: "What happens when a or b is not a number?",
        createdAt: new Date(),
    },
];

// ── Tests ─────────────────────────────────────────────────────────────────────

describe("createCodeReview", () => {
    beforeEach(() => {
        vi.mocked(db.select).mockReset();
        vi.mocked(db.insert).mockReset();
        vi.mocked(generateCodeReview).mockReset();
        vi.mocked(checkReviewTone).mockReset();
    });

    // ── Route 1: successful generation with comments ──────────────────────────

    it("generates, passes guardrail, inserts, and returns review comment rows", async () => {
        vi.mocked(db.select).mockReturnValueOnce(selectSingleRow([SUBMISSION_CORRECT]) as any);
        vi.mocked(generateCodeReview).mockResolvedValueOnce({ comments: GENERATED_COMMENTS });
        vi.mocked(checkReviewTone).mockResolvedValueOnce({ passed: true, reason: "All good." });
        vi.mocked(db.insert).mockReturnValueOnce(insertChain(INSERTED_ROWS) as any);

        const result = await createCodeReview("sub-1");

        expect(result).toHaveLength(1);
        expect(result[0].lineNumber).toBe(1);
        expect(db.insert).toHaveBeenCalledOnce();
    });

    // ── Route 2: clean code → empty array returned without insert ─────────────

    it("returns [] without inserting when generateCodeReview returns no comments", async () => {
        vi.mocked(db.select).mockReturnValueOnce(selectSingleRow([SUBMISSION_CORRECT]) as any);
        vi.mocked(generateCodeReview).mockResolvedValueOnce({ comments: [] });
        vi.mocked(checkReviewTone).mockResolvedValueOnce({ passed: true, reason: "Nothing to evaluate." });

        const result = await createCodeReview("sub-1");

        expect(result).toHaveLength(0);
        expect(db.insert).not.toHaveBeenCalled();
    });

    // ── Route eligibility (Decision 1) ────────────────────────────────────────

    it("accepts route=correct and proceeds to generation", async () => {
        vi.mocked(db.select).mockReturnValueOnce(
            selectSingleRow([{ ...SUBMISSION_CORRECT, route: "correct" }]) as any
        );
        vi.mocked(generateCodeReview).mockResolvedValueOnce({ comments: [] });
        vi.mocked(checkReviewTone).mockResolvedValueOnce({ passed: true, reason: "ok" });

        await expect(createCodeReview("sub-1")).resolves.toEqual([]);
        expect(generateCodeReview).toHaveBeenCalledOnce();
    });

    it("accepts route=needs_diagnosis and proceeds to generation", async () => {
        vi.mocked(db.select).mockReturnValueOnce(
            selectSingleRow([{ ...SUBMISSION_CORRECT, route: "needs_diagnosis" }]) as any
        );
        vi.mocked(generateCodeReview).mockResolvedValueOnce({ comments: [] });
        vi.mocked(checkReviewTone).mockResolvedValueOnce({ passed: true, reason: "ok" });

        await expect(createCodeReview("sub-1")).resolves.toEqual([]);
        expect(generateCodeReview).toHaveBeenCalledOnce();
    });

    it("accepts route=runtime_error and proceeds to generation", async () => {
        vi.mocked(db.select).mockReturnValueOnce(
            selectSingleRow([{ ...SUBMISSION_CORRECT, route: "runtime_error" }]) as any
        );
        vi.mocked(generateCodeReview).mockResolvedValueOnce({ comments: [] });
        vi.mocked(checkReviewTone).mockResolvedValueOnce({ passed: true, reason: "ok" });

        await expect(createCodeReview("sub-1")).resolves.toEqual([]);
        expect(generateCodeReview).toHaveBeenCalledOnce();
    });

    it("throws INVALID_ROUTE_FOR_REVIEW for route=syntax_error", async () => {
        vi.mocked(db.select).mockReturnValueOnce(
            selectSingleRow([{ ...SUBMISSION_CORRECT, route: "syntax_error" }]) as any
        );

        await expect(createCodeReview("sub-1")).rejects.toMatchObject({
            code: "INVALID_ROUTE_FOR_REVIEW",
        });
        expect(generateCodeReview).not.toHaveBeenCalled();
    });

    it("throws INVALID_ROUTE_FOR_REVIEW for route=unparseable", async () => {
        vi.mocked(db.select).mockReturnValueOnce(
            selectSingleRow([{ ...SUBMISSION_CORRECT, route: "unparseable" }]) as any
        );

        await expect(createCodeReview("sub-1")).rejects.toMatchObject({
            code: "INVALID_ROUTE_FOR_REVIEW",
        });
        expect(generateCodeReview).not.toHaveBeenCalled();
    });

    // ── Other guard checks ────────────────────────────────────────────────────

    it("throws NOT_FOUND when the submission does not exist", async () => {
        vi.mocked(db.select).mockReturnValueOnce(selectSingleRow([]) as any);

        await expect(createCodeReview("sub-missing")).rejects.toMatchObject({
            code: "NOT_FOUND",
        });
        expect(generateCodeReview).not.toHaveBeenCalled();
    });

    it("throws INVALID_SUBMISSION_TYPE for a math submission", async () => {
        vi.mocked(db.select).mockReturnValueOnce(
            selectSingleRow([{ ...SUBMISSION_CORRECT, submissionType: "math" }]) as any
        );

        await expect(createCodeReview("sub-1")).rejects.toMatchObject({
            code: "INVALID_SUBMISSION_TYPE",
        });
        expect(generateCodeReview).not.toHaveBeenCalled();
    });

    it("throws REVIEW_MISSING_CONTENT when submission content is null", async () => {
        vi.mocked(db.select).mockReturnValueOnce(
            selectSingleRow([{ ...SUBMISSION_CORRECT, content: null }]) as any
        );

        await expect(createCodeReview("sub-1")).rejects.toMatchObject({
            code: "REVIEW_MISSING_CONTENT",
        });
        expect(generateCodeReview).not.toHaveBeenCalled();
    });

    // ── AI error propagation ──────────────────────────────────────────────────

    it("propagates AIProviderError from generateCodeReview without wrapping it", async () => {
        vi.mocked(db.select).mockReturnValueOnce(selectSingleRow([SUBMISSION_CORRECT]) as any);
        vi.mocked(generateCodeReview).mockRejectedValueOnce(
            new AppError("AI failed", 502, "AI_PROVIDER_ERROR")
        );

        await expect(createCodeReview("sub-1")).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR",
        });
        expect(db.insert).not.toHaveBeenCalled();
    });

    it("propagates AIProviderError from checkReviewTone without wrapping it", async () => {
        vi.mocked(db.select).mockReturnValueOnce(selectSingleRow([SUBMISSION_CORRECT]) as any);
        vi.mocked(generateCodeReview).mockResolvedValueOnce({ comments: GENERATED_COMMENTS });
        vi.mocked(checkReviewTone).mockRejectedValueOnce(
            new AppError("guardrail AI failed", 502, "AI_PROVIDER_ERROR")
        );

        await expect(createCodeReview("sub-1")).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR",
        });
        expect(db.insert).not.toHaveBeenCalled();
    });

    // ── Guardrail fallback (Decision 2) ───────────────────────────────────────

    it("returns [] without inserting when the tone guardrail fails", async () => {
        vi.mocked(db.select).mockReturnValueOnce(selectSingleRow([SUBMISSION_CORRECT]) as any);
        vi.mocked(generateCodeReview).mockResolvedValueOnce({ comments: GENERATED_COMMENTS });
        vi.mocked(checkReviewTone).mockResolvedValueOnce({
            passed: false,
            reason: "Comment on line 1 is judgmental.",
        });

        const result = await createCodeReview("sub-1");

        expect(result).toHaveLength(0);
        expect(db.insert).not.toHaveBeenCalled();
    });

    // ── DB insert failure ─────────────────────────────────────────────────────

    it("wraps a DB insert failure as REVIEW_STORAGE_ERROR", async () => {
        vi.mocked(db.select).mockReturnValueOnce(selectSingleRow([SUBMISSION_CORRECT]) as any);
        vi.mocked(generateCodeReview).mockResolvedValueOnce({ comments: GENERATED_COMMENTS });
        vi.mocked(checkReviewTone).mockResolvedValueOnce({ passed: true, reason: "ok" });
        vi.mocked(db.insert).mockReturnValueOnce({
            values: vi.fn().mockReturnValue({
                returning: vi.fn().mockRejectedValue(new Error("db down")),
            }),
        } as any);

        await expect(createCodeReview("sub-1")).rejects.toMatchObject({
            code: "REVIEW_STORAGE_ERROR",
        });
    });
});
