import { describe, it, expect, vi, beforeEach } from "vitest";
import { checkReviewTone } from "../../../features/ai/hintGeneration/toneGuardrail.js";
import { generateObject, NoObjectGeneratedError } from "ai";

vi.mock("ai", () => {
    class MockNoObjectGeneratedError extends Error {
        static isInstance(err: any) {
            return err instanceof MockNoObjectGeneratedError;
        }
    }
    return {
        generateObject: vi.fn(),
        NoObjectGeneratedError: MockNoObjectGeneratedError,
    };
});

const SAMPLE_COMMENTS = [
    { lineNumber: 3, comment: "What would happen if the input were zero here?" },
];

describe("checkReviewTone", () => {
    beforeEach(() => {
        vi.mocked(generateObject).mockReset();
    });

    it("returns passed=true without calling the AI when given an empty comments array", async () => {
        const result = await checkReviewTone([]);
        expect(result.passed).toBe(true);
        expect(generateObject).not.toHaveBeenCalled();
    });

    it("returns passed=true when the AI confirms the tone is supportive", async () => {
        vi.mocked(generateObject).mockResolvedValueOnce({
            object: { passed: true, reason: "All comments are Socratic and encouraging." },
        } as any);

        const result = await checkReviewTone(SAMPLE_COMMENTS);
        expect(result.passed).toBe(true);
        expect(result.reason).toBe("All comments are Socratic and encouraging.");
        expect(generateObject).toHaveBeenCalledOnce();
    });

    it("returns passed=false when the AI detects punitive content", async () => {
        vi.mocked(generateObject).mockResolvedValueOnce({
            object: {
                passed: false,
                reason: "Comment on line 3 is judgmental in tone.",
            },
        } as any);

        const result = await checkReviewTone(SAMPLE_COMMENTS);
        expect(result.passed).toBe(false);
        expect(result.reason).toContain("line 3");
    });

    it("throws AIProviderError with AI_PROVIDER_ERROR when NoObjectGeneratedError is thrown", async () => {
        const err = new Error("guardrail model refused");
        Object.setPrototypeOf(err, NoObjectGeneratedError.prototype);
        vi.mocked(generateObject).mockRejectedValueOnce(err);

        await expect(checkReviewTone(SAMPLE_COMMENTS)).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR",
            message: "AI could not evaluate the tone of the generated review comments",
        });
    });

    it("throws AIProviderError with AI_PROVIDER_ERROR on a generic error", async () => {
        vi.mocked(generateObject).mockRejectedValueOnce(new Error("timeout"));

        await expect(checkReviewTone(SAMPLE_COMMENTS)).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR",
            message: "Tone guardrail check failed",
        });
    });
});

import { checkRemarkTone } from "../../../features/ai/hintGeneration/toneGuardrail.js";

describe("checkRemarkTone", () => {
    beforeEach(() => {
        vi.mocked(generateObject).mockReset();
    });

    it("returns passed=true for checkRemarkTone when safe", async () => {
        vi.mocked(generateObject).mockResolvedValueOnce({
            object: { passed: true, reason: "Good" },
        } as any);
        const result = await checkRemarkTone("safe remark");
        expect(result.passed).toBe(true);
    });

    it("returns passed=false for checkRemarkTone when punitive", async () => {
        vi.mocked(generateObject).mockResolvedValueOnce({
            object: { passed: false, reason: "Harsh" },
        } as any);
        const result = await checkRemarkTone("punitive remark");
        expect(result.passed).toBe(false);
    });

    it("throws AIProviderError on failure in checkRemarkTone", async () => {
        vi.mocked(generateObject).mockRejectedValueOnce(new Error("Net error"));
        await expect(checkRemarkTone("remark")).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR"
        });
    });
});
