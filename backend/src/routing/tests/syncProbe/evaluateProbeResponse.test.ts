import { describe, it, expect, vi, beforeEach } from "vitest";
import { evaluateProbeResponse } from "../../../features/ai/syncProbe/evaluateProbeResponse.js";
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

describe("evaluateProbeResponse", () => {
    beforeEach(() => {
        vi.mocked(generateObject).mockReset();
    });

    it("returns solid assessment", async () => {
        vi.mocked(generateObject).mockResolvedValueOnce({
            object: { assessment: "solid", remark: "Great!" },
        } as any);

        const result = await evaluateProbeResponse({ question: "q", response: "r" });
        expect(result).toEqual({ assessment: "solid", remark: "Great!" });
    });

    it("returns partial assessment", async () => {
        vi.mocked(generateObject).mockResolvedValueOnce({
            object: { assessment: "partial", remark: "Ok!" },
        } as any);

        const result = await evaluateProbeResponse({ question: "q", response: "r" });
        expect(result).toEqual({ assessment: "partial", remark: "Ok!" });
    });

    it("returns weak assessment", async () => {
        vi.mocked(generateObject).mockResolvedValueOnce({
            object: { assessment: "weak", remark: "Try again!" },
        } as any);

        const result = await evaluateProbeResponse({ question: "q", response: "r" });
        expect(result).toEqual({ assessment: "weak", remark: "Try again!" });
    });

    it("throws AIProviderError on NoObjectGeneratedError", async () => {
        const err = new Error();
        Object.setPrototypeOf(err, NoObjectGeneratedError.prototype);
        vi.mocked(generateObject).mockRejectedValueOnce(err);

        await expect(evaluateProbeResponse({ question: "q", response: "r" })).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR",
        });
    });

    it("throws AIProviderError on generic error", async () => {
        vi.mocked(generateObject).mockRejectedValueOnce(new Error("Net error"));

        await expect(evaluateProbeResponse({ question: "q", response: "r" })).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR",
        });
    });
});
