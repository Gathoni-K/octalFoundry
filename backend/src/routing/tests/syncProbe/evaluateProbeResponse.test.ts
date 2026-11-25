import { describe, it, expect, vi, beforeEach } from "vitest";
import { evaluateProbeResponse } from "../../../features/ai/syncProbe/evaluateProbeResponse.js";
import { generateObject, NoObjectGeneratedError } from "ai";
import { db } from "../../../db/client.js";

vi.mock("../../../lib/ai/modelConfig.js", () => ({
    models: { fastInstruct: {} },
}));

vi.mock("../../../db/client.js", () => ({
    db: {
        update: vi.fn(),
        insert: vi.fn(),
    },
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

describe("evaluateProbeResponse", () => {
    beforeEach(() => {
        vi.mocked(generateObject).mockReset();
        vi.mocked(db.update).mockReset();
        vi.mocked(db.insert).mockReset();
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

    it("evaluates multiple-choice probes deterministically without calling AI", async () => {
        const solidResult = await evaluateProbeResponse({
            question: "What is 2 + 2?",
            response: "B",
            questionType: "multiple_choice",
            selectedOption: "B",
            correctAnswer: "b",
        });
        expect(solidResult.assessment).toBe("solid");
        expect(generateObject).not.toHaveBeenCalled();

        const weakResult = await evaluateProbeResponse({
            question: "What is 2 + 2?",
            response: "A",
            questionType: "multiple_choice",
            selectedOption: "A",
            correctAnswer: "B",
        });
        expect(weakResult.assessment).toBe("weak");
        expect(generateObject).not.toHaveBeenCalled();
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

    it("marks active misconception as resolved when assessment is solid", async () => {
        vi.mocked(generateObject).mockResolvedValueOnce({
            object: { assessment: "solid", remark: "Spot on!" },
        } as any);

        const updateWhereMock = vi.fn().mockResolvedValue([]);
        vi.mocked(db.update).mockReturnValueOnce({
            set: vi.fn().mockReturnValue({
                where: updateWhereMock,
            }),
        } as any);

        const result = await evaluateProbeResponse({
            question: "Why flip inequality?",
            response: "Because dividing by negative reverses order",
            userId: "user-1",
            milestoneId: "milestone-1",
            misconception: "Forgot to flip inequality",
        });

        expect(result.assessment).toBe("solid");
        expect(db.update).toHaveBeenCalled();
        expect(updateWhereMock).toHaveBeenCalled();
    });

    it("increments misconception frequency when assessment is weak", async () => {
        vi.mocked(generateObject).mockResolvedValueOnce({
            object: { assessment: "weak", remark: "Review step 3." },
        } as any);

        const onConflictDoUpdateMock = vi.fn().mockResolvedValue([]);
        vi.mocked(db.insert).mockReturnValueOnce({
            values: vi.fn().mockReturnValue({
                onConflictDoUpdate: onConflictDoUpdateMock,
            }),
        } as any);

        const result = await evaluateProbeResponse({
            question: "Why flip inequality?",
            response: "It doesn't change",
            userId: "user-1",
            milestoneId: "milestone-1",
            misconception: "Forgot to flip inequality",
        });

        expect(result.assessment).toBe("weak");
        expect(db.insert).toHaveBeenCalled();
        expect(onConflictDoUpdateMock).toHaveBeenCalled();
    });
});
