import { describe, it, expect, vi, beforeEach } from "vitest";
import { generateCodeReview } from "../../../features/ai/hintGeneration/generateCodeReview.js";
import { generateObject, NoObjectGeneratedError } from "ai";
import { AIProviderError } from "../../../middleware/errorHandler.js";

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

describe("generateCodeReview", () => {
    beforeEach(() => {
        vi.mocked(generateObject).mockReset();
    });

    it("returns an array of line-anchored comments on success", async () => {
        vi.mocked(generateObject).mockResolvedValueOnce({
            object: {
                comments: [
                    { lineNumber: 3, comment: "What would happen if the input were negative here?" },
                    { lineNumber: 7, comment: "Could you think about what this returns when the list is empty?" },
                ],
            },
        } as any);

        const result = await generateCodeReview("function foo() {}", "javascript");
        expect(result.comments).toHaveLength(2);
        expect(result.comments[0].lineNumber).toBe(3);
        expect(result.comments[1].lineNumber).toBe(7);
    });

    it("returns an empty comments array when the code needs no comments", async () => {
        vi.mocked(generateObject).mockResolvedValueOnce({
            object: { comments: [] },
        } as any);

        const result = await generateCodeReview("const x = 1;", "javascript");
        expect(result.comments).toHaveLength(0);
    });

    it("throws AIProviderError with AI_PROVIDER_ERROR when NoObjectGeneratedError is thrown", async () => {
        const err = new Error("model refused");
        Object.setPrototypeOf(err, NoObjectGeneratedError.prototype);
        vi.mocked(generateObject).mockRejectedValueOnce(err);

        await expect(generateCodeReview("const x = 1;", "python")).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR",
            message: "AI could not generate a valid code review for this submission",
        });
    });

    it("throws AIProviderError with AI_PROVIDER_ERROR on a generic error", async () => {
        vi.mocked(generateObject).mockRejectedValueOnce(new Error("network timeout"));

        await expect(generateCodeReview("const x = 1;", "typescript")).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR",
            message: "Code review generation failed",
        });
    });
});
