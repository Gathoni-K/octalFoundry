import { Response, NextFunction } from "express";
import { db } from "../db/client.js";
import { aiUsageLogs } from "../db/schema/ai/aiUsage.js";
import { userActivityLogs } from "../db/schema/userActivity.js";
import { users } from "../db/schema/users.js";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";
import { ForbiddenError } from "../middleware/errorHandler.js";
import { desc, eq, gte, sql } from "drizzle-orm";

// Estimated blended cost per 1,000 tokens (USD) based on Cloudflare Workers AI pricing
const DEFAULT_COST_PER_1K_TOKENS_USD = 0.0005;

const MODEL_COST_PER_1K_TOKENS_USD: Record<string, number> = {
    "@cf/meta/llama-3.3-70b-instruct-fp8-fast": 0.0008,
    "@cf/deepseek-ai/deepseek-r1-distill-qwen-32b": 0.001,
    "@cf/meta/llama-3.2-11b-vision-instruct": 0.0005,
    "@cf/baai/bge-base-en-v1.5": 0.0001,
};

function estimateCostUsd(totalTokens: number, model?: string): number {
    const rate = model
        ? (MODEL_COST_PER_1K_TOKENS_USD[model] ?? DEFAULT_COST_PER_1K_TOKENS_USD)
        : DEFAULT_COST_PER_1K_TOKENS_USD;
    return Number(((totalTokens / 1000) * rate).toFixed(6));
}

export async function getAdminAiUsageHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    if (req.user?.role !== "admin") {
        next(new ForbiddenError("Admin access required"));
        return;
    }

    try {
        const [totalsRow] = await db
            .select({
                totalTokens: sql<number>`coalesce(sum(${aiUsageLogs.totalTokens}), 0)::int`,
                totalPromptTokens: sql<number>`coalesce(sum(${aiUsageLogs.promptTokens}), 0)::int`,
                totalCompletionTokens: sql<number>`coalesce(sum(${aiUsageLogs.completionTokens}), 0)::int`,
                totalRequests: sql<number>`count(*)::int`,
            })
            .from(aiUsageLogs);

        const byFeatureRows = await db
            .select({
                feature: aiUsageLogs.feature,
                totalTokens: sql<number>`coalesce(sum(${aiUsageLogs.totalTokens}), 0)::int`,
                promptTokens: sql<number>`coalesce(sum(${aiUsageLogs.promptTokens}), 0)::int`,
                completionTokens: sql<number>`coalesce(sum(${aiUsageLogs.completionTokens}), 0)::int`,
                requests: sql<number>`count(*)::int`,
            })
            .from(aiUsageLogs)
            .groupBy(aiUsageLogs.feature)
            .orderBy(desc(sql`coalesce(sum(${aiUsageLogs.totalTokens}), 0)`));

        const byModelRows = await db
            .select({
                model: aiUsageLogs.model,
                totalTokens: sql<number>`coalesce(sum(${aiUsageLogs.totalTokens}), 0)::int`,
                requests: sql<number>`count(*)::int`,
            })
            .from(aiUsageLogs)
            .groupBy(aiUsageLogs.model)
            .orderBy(desc(sql`coalesce(sum(${aiUsageLogs.totalTokens}), 0)`));

        const topUsersRows = await db
            .select({
                userId: aiUsageLogs.userId,
                displayName: users.displayName,
                email: users.email,
                totalTokens: sql<number>`coalesce(sum(${aiUsageLogs.totalTokens}), 0)::int`,
                requests: sql<number>`count(*)::int`,
            })
            .from(aiUsageLogs)
            .leftJoin(users, eq(aiUsageLogs.userId, users.id))
            .where(sql`${aiUsageLogs.userId} IS NOT NULL`)
            .groupBy(aiUsageLogs.userId, users.displayName, users.email)
            .orderBy(desc(sql`coalesce(sum(${aiUsageLogs.totalTokens}), 0)`))
            .limit(5);

        const totalEstimatedCostUsd = Number(
            byModelRows
                .reduce((acc, row) => acc + estimateCostUsd(Number(row.totalTokens), row.model), 0)
                .toFixed(6)
        );

        res.status(200).json({
            summary: {
                totalTokens: Number(totalsRow?.totalTokens ?? 0),
                totalPromptTokens: Number(totalsRow?.totalPromptTokens ?? 0),
                totalCompletionTokens: Number(totalsRow?.totalCompletionTokens ?? 0),
                totalRequests: Number(totalsRow?.totalRequests ?? 0),
                estimatedCostUsd: totalEstimatedCostUsd,
            },
            byFeature: byFeatureRows.map((row) => ({
                feature: row.feature,
                totalTokens: Number(row.totalTokens),
                promptTokens: Number(row.promptTokens),
                completionTokens: Number(row.completionTokens),
                requests: Number(row.requests),
                estimatedCostUsd: estimateCostUsd(Number(row.totalTokens)),
            })),
            byModel: byModelRows.map((row) => ({
                model: row.model,
                totalTokens: Number(row.totalTokens),
                requests: Number(row.requests),
                estimatedCostUsd: estimateCostUsd(Number(row.totalTokens), row.model),
            })),
            topUsers: topUsersRows.map((row) => ({
                userId: row.userId,
                displayName: row.displayName ?? "Unknown",
                email: row.email ?? null,
                totalTokens: Number(row.totalTokens),
                requests: Number(row.requests),
                estimatedCostUsd: estimateCostUsd(Number(row.totalTokens)),
            })),
        });
    } catch (err) {
        next(err);
    }
}

export async function getAdminAnalyticsHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    if (req.user?.role !== "admin") {
        next(new ForbiddenError("Admin access required"));
        return;
    }

    try {
        const startOfDay = new Date();
        startOfDay.setUTCHours(0, 0, 0, 0);

        const startOfMonth = new Date();
        startOfMonth.setUTCDate(1);
        startOfMonth.setUTCHours(0, 0, 0, 0);

        const [[totalUsersRow], [dauRow], [mauRow]] = await Promise.all([
            db.select({ count: sql<number>`count(*)::int` }).from(users),
            db
                .select({ count: sql<number>`count(distinct ${userActivityLogs.userId})::int` })
                .from(userActivityLogs)
                .where(gte(userActivityLogs.createdAt, startOfDay)),
            db
                .select({ count: sql<number>`count(distinct ${userActivityLogs.userId})::int` })
                .from(userActivityLogs)
                .where(gte(userActivityLogs.createdAt, startOfMonth)),
        ]);

        const totalUsers = Number(totalUsersRow?.count ?? 0);
        const dau = Number(dauRow?.count ?? 0);
        const mau = Number(mauRow?.count ?? 0);
        const dauMauRatio = mau > 0 ? Number((dau / mau).toFixed(4)) : 0;

        res.status(200).json({
            totalUsers,
            dau,
            mau,
            dauMauRatio,
        });
    } catch (err) {
        next(err);
    }
}

