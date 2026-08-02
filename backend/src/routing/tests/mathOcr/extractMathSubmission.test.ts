import { describe, it, expect, vi, beforeEach } from "vitest";
import { extractMathSubmission } from "../../../features/ai/mathOcr/extractMathSubmission.js";
import { generateObject, NoObjectGeneratedError } from "ai";
import { AIProviderError } from "../../../middlewares/errorHandler.js";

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

describe("extractMathSubmission", () => {
    beforeEach(() => {
        vi.mocked(generateObject).mockReset();
    });

    it("returns valid extraction steps on success", async () => {
        vi.mocked(generateObject).mockResolvedValueOnce({
            object: { steps: [{ stepNumber: 1, content: "x = 5", confidence: "high" }] }
        } as any);

        const result = await extractMathSubmission("https://example.com/img.jpg");
        expect(result.steps[0].content).toBe("x = 5");
    });

    it("rethrows NoObjectGeneratedError as AIProviderError", async () => {
        const err = new Error("Failed");
        Object.setPrototypeOf(err, NoObjectGeneratedError.prototype);
        vi.mocked(generateObject).mockRejectedValueOnce(err);

        await expect(extractMathSubmission("https://example.com/img.jpg")).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR",
            message: "AI could not extract a valid math step structure from the image"
        });
    });

    it("rethrows generic error as AIProviderError", async () => {
        vi.mocked(generateObject).mockRejectedValueOnce(new Error("Generic error"));
        await expect(extractMathSubmission("https://example.com/img.jpg")).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR",
            message: "Math extraction failed"
        });
    });
});
