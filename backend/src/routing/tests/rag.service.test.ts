import { describe, it, expect, vi, beforeEach } from "vitest";
import { retrieveRelevantContext } from "../../services/rag.service.js";
import { generateEmbedding } from "../../lib/ai/embedding.js";
import { db } from "../../db/client.js";

vi.mock("../../lib/ai/embedding.js", () => ({
    generateEmbedding: vi.fn(),
}));

vi.mock("../../db/client.js", () => ({
    db: {
        select: vi.fn(),
    },
}));

function mockDbSelectChain(rows: any[]) {
    return {
        from: vi.fn().mockReturnValue({
            innerJoin: vi.fn().mockReturnValue({
                where: vi.fn().mockReturnValue({
                    orderBy: vi.fn().mockReturnValue({
                        limit: vi.fn().mockResolvedValue(rows),
                    }),
                }),
            }),
        }),
    };
}

describe("retrieveRelevantContext", () => {
    beforeEach(() => {
        vi.mocked(generateEmbedding).mockReset();
        vi.mocked(db.select).mockReset();
    });

    it("returns empty array immediately if queryText is empty or whitespace", async () => {
        const result1 = await retrieveRelevantContext("user-1", "");
        const result2 = await retrieveRelevantContext("user-1", "   ");

        expect(result1).toEqual([]);
        expect(result2).toEqual([]);
        expect(generateEmbedding).not.toHaveBeenCalled();
        expect(db.select).not.toHaveBeenCalled();
    });

    it("generates embedding and retrieves matching chunk contents", async () => {
        const fakeEmbedding = [0.1, 0.2, 0.3];
        vi.mocked(generateEmbedding).mockResolvedValueOnce(fakeEmbedding);

        const fakeRows = [
            { content: "Excerpt 1: Polynomial factors" },
            { content: "Excerpt 2: Roots of equations" },
        ];
        vi.mocked(db.select).mockReturnValueOnce(mockDbSelectChain(fakeRows) as any);

        const result = await retrieveRelevantContext("user-1", "factoring polynomials", 2);

        expect(generateEmbedding).toHaveBeenCalledWith("factoring polynomials");
        expect(result).toEqual([
            "Excerpt 1: Polynomial factors",
            "Excerpt 2: Roots of equations",
        ]);
    });

    it("propagates error if generateEmbedding fails", async () => {
        vi.mocked(generateEmbedding).mockRejectedValueOnce(new Error("AI embedding failed"));

        await expect(retrieveRelevantContext("user-1", "query")).rejects.toThrow("AI embedding failed");
        expect(db.select).not.toHaveBeenCalled();
    });
});

