import { describe, it, expect, vi, beforeEach } from "vitest";
import { generateProbingQuestion } from "../../../features/ai/syncProbe/generateProbingQuestion.js";
import { generateObject, NoObjectGeneratedError } from "ai";

vi.mock("../../../lib/ai/modelConfig.js", () => ({
    models: { fastInstruct: {} },
}));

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

describe("generateProbingQuestion", () => {
    beforeEach(() => {
        vi.mocked(generateObject).mockReset();
    });

    it("returns a valid question", async () => {
        vi.mocked(generateObject).mockResolvedValueOnce({
            object: { question: "What is a loop?" },
        } as any);

        const result = await generateProbingQuestion({ milestoneTitle: "Loops", milestoneDescription: "Loops in code" });
        expect(result.question).toBe("What is a loop?");
    });

    it("injects misconception and contextChunks into prompt when provided", async () => {
        vi.mocked(generateObject).mockResolvedValueOnce({
            object: { question: "Targeted question about loop bounds" },
        } as any);

        const result = await generateProbingQuestion({
            milestoneTitle: "For Loops",
            milestoneDescription: "Iterating through arrays",
            misconception: "Off-by-one error at array boundary",
            contextChunks: ["Array indexing starts at 0", "length - 1 is the last index"],
        });

        expect(result.question).toBe("Targeted question about loop bounds");
        const callArgs = vi.mocked(generateObject).mock.calls[0][0];
        expect(callArgs.prompt).toContain("Off-by-one error at array boundary");
        expect(callArgs.prompt).toContain("Array indexing starts at 0");
        expect(callArgs.prompt).toContain("length - 1 is the last index");
        expect(callArgs.prompt).toContain("Relevant Context from Student's Uploaded Resources");
    });

    it("throws AIProviderError with specific message on NoObjectGeneratedError", async () => {
        const err = new Error();
        Object.setPrototypeOf(err, NoObjectGeneratedError.prototype);
        vi.mocked(generateObject).mockRejectedValueOnce(err);

        await expect(generateProbingQuestion({ milestoneTitle: "t", milestoneDescription: "d" })).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR",
            message: "AI failed to generate a probing question object",
        });
    });

    it("throws AIProviderError with generic message on other error", async () => {
        vi.mocked(generateObject).mockRejectedValueOnce(new Error("Net error"));

        await expect(generateProbingQuestion({ milestoneTitle: "t", milestoneDescription: "d" })).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR",
            message: "AI provider error during probing question generation",
        });
    });
});
