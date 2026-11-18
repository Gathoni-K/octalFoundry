import { describe, it, expect, vi, beforeEach } from "vitest";
import { generateEmbedding } from "../../lib/ai/embedding.js";
import { embed } from "ai";

vi.mock("../../lib/ai/modelConfig.js", () => ({
    models: {
        embeddings: {},
    },
}));

vi.mock("ai", () => ({
    embed: vi.fn(),
}));

describe("generateEmbedding", () => {
    beforeEach(() => {
        vi.mocked(embed).mockReset();
    });

    it("returns embedding vector from embed", async () => {
        const fakeEmbedding = [0.1, 0.2, 0.3];
        vi.mocked(embed).mockResolvedValueOnce({
            embedding: fakeEmbedding,
            usage: { tokens: 5 },
        } as any);

        const result = await generateEmbedding("test query");
        expect(result).toEqual(fakeEmbedding);
    });

    it("wraps failure in AIProviderError", async () => {
        vi.mocked(embed).mockRejectedValueOnce(new Error("provider down"));

        await expect(generateEmbedding("test query")).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR",
            message: "Failed to generate embedding",
        });
    });
});

