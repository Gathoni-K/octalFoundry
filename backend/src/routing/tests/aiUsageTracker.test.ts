import { describe, it, expect, vi, beforeEach } from "vitest";
import { trackAIUsage, checkDailyAITokenLimit } from "../../lib/ai/tracker.js";
import { getAdminAiUsageHandler } from "../../controllers/adminAiUsageController.js";
import { db } from "../../db/client.js";
import { AppError, ForbiddenError } from "../../middleware/errorHandler.js";

vi.mock("../../db/client.js", () => ({
    db: {
        select: vi.fn(),
        insert: vi.fn(),
    },
}));

interface MockSelectChain {
    from: ReturnType<typeof vi.fn>;
    where: ReturnType<typeof vi.fn>;
    leftJoin: ReturnType<typeof vi.fn>;
    groupBy: ReturnType<typeof vi.fn>;
    orderBy: ReturnType<typeof vi.fn>;
    limit: ReturnType<typeof vi.fn>;
}

function mockSelectChain(result: unknown): MockSelectChain {
    const chain: MockSelectChain = {
        from: vi.fn(() => chain),
        where: vi.fn(() => chain),
        leftJoin: vi.fn(() => chain),
        groupBy: vi.fn(() => chain),
        orderBy: vi.fn(() => chain),
        // limit() is the terminal call in every real query; resolving here is enough
        limit: vi.fn(() => Promise.resolve(result)),
    };
    return chain;
}

describe("AI Usage Tracker & Cost Auditing", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        delete process.env.AI_DAILY_TOKEN_LIMIT;
    });

    it("records token usage from AI SDK v7 LanguageModelUsage (inputTokens/outputTokens)", async () => {
        vi.mocked(db.select).mockReturnValueOnce(mockSelectChain([{ usedToday: 100 }]) as any);
        const valuesMock = vi.fn().mockResolvedValueOnce(undefined);
        vi.mocked(db.insert).mockReturnValueOnce({ values: valuesMock } as any);

        await trackAIUsage("user-1", "diagnosis", "@cf/deepseek-ai/deepseek-r1-distill-qwen-32b", {
            inputTokens: 120,
            outputTokens: 80,
            totalTokens: 200,
        });

        expect(valuesMock).toHaveBeenCalledWith({
            userId: "user-1",
            feature: "diagnosis",
            model: "@cf/deepseek-ai/deepseek-r1-distill-qwen-32b",
            promptTokens: 120,
            completionTokens: 80,
            totalTokens: 200,
        });
    });

    it("records embedding usage using tokens field", async () => {
        vi.mocked(db.select).mockReturnValueOnce(mockSelectChain([{ usedToday: 0 }]) as any);
        const valuesMock = vi.fn().mockResolvedValueOnce(undefined);
        vi.mocked(db.insert).mockReturnValueOnce({ values: valuesMock } as any);

        await trackAIUsage("user-2", "embedding", "@cf/baai/bge-base-en-v1.5", {
            tokens: 45,
        });

        expect(valuesMock).toHaveBeenCalledWith({
            userId: "user-2",
            feature: "embedding",
            model: "@cf/baai/bge-base-en-v1.5",
            promptTokens: 45,
            completionTokens: 0,
            totalTokens: 45,
        });
    });

    it("throws 429 AI_RATE_LIMIT_EXCEEDED when daily token limit is reached", async () => {
        process.env.AI_DAILY_TOKEN_LIMIT = "50000";
        vi.mocked(db.select).mockReturnValueOnce(mockSelectChain([{ usedToday: 50000 }]) as any);

        await expect(checkDailyAITokenLimit("user-heavy")).rejects.toThrow(AppError);
    });

    it("rejects non-admin users on GET /api/admin/ai-usage", async () => {
        const req = { user: { id: "u1", role: "student" } } as any;
        const res = { status: vi.fn().mockReturnThis(), json: vi.fn() } as any;
        const next = vi.fn();

        await getAdminAiUsageHandler(req, res, next);
        expect(next).toHaveBeenCalledWith(expect.any(ForbiddenError));
    });

    it("aggregates summary, feature breakdown, and top 5 users for admin", async () => {
        vi.mocked(db.select)
            .mockReturnValueOnce(mockSelectChain([{ totalTokens: 1000, totalPromptTokens: 600, totalCompletionTokens: 400, totalRequests: 5 }]) as any)
            .mockReturnValueOnce(mockSelectChain([{ feature: "diagnosis", totalTokens: 1000, promptTokens: 600, completionTokens: 400, requests: 5 }]) as any)
            .mockReturnValueOnce(mockSelectChain([{ model: "@cf/deepseek-ai/deepseek-r1-distill-qwen-32b", totalTokens: 1000, requests: 5 }]) as any)
            .mockReturnValueOnce(mockSelectChain([{ userId: "u1", displayName: "Alice", email: "alice@example.com", totalTokens: 1000, requests: 5 }]) as any);

        const req = { user: { id: "admin-1", role: "admin" } } as any;
        const res = { status: vi.fn().mockReturnThis(), json: vi.fn() } as any;
        const next = vi.fn();

        await getAdminAiUsageHandler(req, res, next);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({
            summary: {
                totalTokens: 1000,
                totalPromptTokens: 600,
                totalCompletionTokens: 400,
                totalRequests: 5,
                estimatedCostUsd: 0.001,
            },
            byFeature: [
                {
                    feature: "diagnosis",
                    totalTokens: 1000,
                    promptTokens: 600,
                    completionTokens: 400,
                    requests: 5,
                    estimatedCostUsd: 0.0005,
                },
            ],
            byModel: [
                {
                    model: "@cf/deepseek-ai/deepseek-r1-distill-qwen-32b",
                    totalTokens: 1000,
                    requests: 5,
                    estimatedCostUsd: 0.001,
                },
            ],
            topUsers: [
                {
                    userId: "u1",
                    displayName: "Alice",
                    email: "alice@example.com",
                    totalTokens: 1000,
                    requests: 5,
                    estimatedCostUsd: 0.0005,
                },
            ],
        });
    });
});

