import { describe, it, expect, vi, beforeEach } from "vitest";
import { generateObject, NoObjectGeneratedError } from "ai";
import { generateRoadmap } from "../../../features/ai/roadmap/generateRoadmap.js";

vi.mock("../../../lib/ai/modelConfig.js", () => ({
    models: {
        reasoning: {},
        fastInstruct: {},
    },
    MODEL_IDS: {
        fastInstruct: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
        reasoning: "@cf/deepseek-ai/deepseek-r1-distill-qwen-32b",
        guardrail: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
        vision: "@cf/meta/llama-3.2-11b-vision-instruct",
        embeddings: "@cf/baai/bge-base-en-v1.5",
    },
}));

vi.mock("ai", async () => {
    const actual = await vi.importActual<typeof import("ai")>("ai");
    return {
        ...actual,
        generateObject: vi.fn(),
    };
});

describe("generateRoadmap", () => {
    beforeEach(() => {
        vi.mocked(generateObject).mockReset();
    });

    it("returns milestones for a normal topic, unmarked as truncated", async () => {
        vi.mocked(generateObject).mockResolvedValueOnce({
            object: {
                milestones: [
                    { title: "Intro to Matrices", description: "d", order: 1, dependsOnOrder: [] },
                    { title: "Matrix Multiplication", description: "d", order: 2, dependsOnOrder: [1] },
                ],
            },
        } as any);

        const result = await generateRoadmap("Linear Algebra Basics");

        expect(result.data.milestones).toHaveLength(2);
        expect(result.wasTruncated).toBe(false);
    });

    it("truncates to MAX_MILESTONES and flags wasTruncated when the AI over-generates", async () => {
        const bloated = Array.from({ length: 14 }, (_, i) => ({
            title: `Step ${i + 1}`,
            description: "d",
            order: i + 1,
            dependsOnOrder: [],
        }));
        vi.mocked(generateObject).mockResolvedValueOnce({ object: { milestones: bloated } } as any);

        const result = await generateRoadmap("Everything about Quantum Computing");

        expect(result.data.milestones).toHaveLength(10);
        expect(result.wasTruncated).toBe(true);
    });

    it("wraps NoObjectGeneratedError as AIProviderError", async () => {
        vi.mocked(generateObject).mockRejectedValueOnce(
            new NoObjectGeneratedError({ message: "bad shape" } as any)
        );

        await expect(generateRoadmap("Malformed topic")).rejects.toMatchObject({
            name: "AppError",
            statusCode: 502,
            code: "AI_PROVIDER_ERROR",
        });
    });

    it("wraps unrelated failures (network, rate limit) as AIProviderError too", async () => {
        vi.mocked(generateObject).mockRejectedValue(new Error("ECONNRESET"));

        await expect(generateRoadmap("Any topic")).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR",
        });
    });
});
