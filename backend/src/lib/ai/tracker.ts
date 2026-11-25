import { db } from "../../db/client.js";
import { aiUsageLogs, type AIFeature } from "../../db/schema/ai/aiUsage.js";
import { AppError } from "../../middleware/errorHandler.js";
import { and, eq, gte, sql } from "drizzle-orm";

export interface AIUsageInput {
    inputTokens?: number;
    outputTokens?: number;
    promptTokens?: number;
    completionTokens?: number;
    totalTokens?: number;
    tokens?: number;
}

const DEFAULT_DAILY_TOKEN_LIMIT = 50_000;

function getDailyTokenLimit(): number {
    const raw = process.env.AI_DAILY_TOKEN_LIMIT;
    const parsed = raw ? Number(raw) : NaN;
    return Number.isFinite(parsed) && parsed > 0 ? parsed : DEFAULT_DAILY_TOKEN_LIMIT;
}

/**
 * Checks whether a user has exceeded their daily AI token allowance.
 * Throws a 429 AppError if the limit has been reached.
 */
export async function checkDailyAITokenLimit(userId?: string): Promise<void> {
    if (!userId) return;

    const limit = getDailyTokenLimit();
    const startOfDay = new Date();
    startOfDay.setUTCHours(0, 0, 0, 0);

    try {
        const rows = await db
            .select({
                usedToday: sql<number>`coalesce(sum(${aiUsageLogs.totalTokens}), 0)::int`,
            })
            .from(aiUsageLogs)
            .where(
                and(
                    eq(aiUsageLogs.userId, userId),
                    gte(aiUsageLogs.createdAt, startOfDay)
                )
            );

        const usedToday = Number(rows?.[0]?.usedToday ?? 0);
        if (usedToday >= limit) {
            throw new AppError(
                `Daily AI token limit (${limit.toLocaleString()} tokens) exceeded. Please try again tomorrow.`,
                429,
                "AI_RATE_LIMIT_EXCEEDED"
            );
        }
    } catch (err) {
        if (err instanceof AppError) throw err;
        // Do not fail the primary request if usage-limit lookup fails (e.g. unmigrated local env or mocked tests)
        console.warn("[AI Tracker] Failed to check daily AI token limit:", err);
    }
}

/**
 * Records AI token usage in `ai_usage_logs` and enforces the per-student daily token guardrail.
 */
export async function trackAIUsage(
    userId: string | undefined,
    feature: AIFeature,
    model: string,
    usage?: AIUsageInput
): Promise<void> {
    const promptTokens = Math.max(
        0,
        Math.round(usage?.promptTokens ?? usage?.inputTokens ?? usage?.tokens ?? 0)
    );
    const completionTokens = Math.max(
        0,
        Math.round(usage?.completionTokens ?? usage?.outputTokens ?? 0)
    );
    const totalTokens = Math.max(
        0,
        Math.round(usage?.totalTokens ?? promptTokens + completionTokens)
    );

    try {
        if (userId) {
            await checkDailyAITokenLimit(userId);
        }

        await db.insert(aiUsageLogs).values({
            userId: userId ?? null,
            feature,
            model,
            promptTokens,
            completionTokens,
            totalTokens,
        });
    } catch (err) {
        if (err instanceof AppError) throw err;
        console.warn(`[AI Tracker] Failed to record AI usage for feature "${feature}":`, err);
    }
}

