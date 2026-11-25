import { pgTable, pgEnum, pgPolicy, uuid, text, integer, timestamp, index } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { authenticatedRole, users } from "../users.js";

export const aiFeatureEnum = pgEnum("ai_feature", [
    "ocr_timetable",
    "ocr_math",
    "diagnosis",
    "embedding",
    "probe_generation",
    "roadmap_generation",
    "industry_mapping",
    "chat",
    "hint_generation",
    "tone_guardrail",
    "probe_evaluation",
]);

export type AIFeature = (typeof aiFeatureEnum.enumValues)[number];

export const aiUsageLogs = pgTable("ai_usage_logs", {
    id: uuid().primaryKey().defaultRandom().notNull(),
    userId: uuid("user_id").references(() => users.id, { onDelete: "cascade" }),
    feature: aiFeatureEnum("feature").notNull(),
    model: text("model").notNull(),
    promptTokens: integer("prompt_tokens").notNull().default(0),
    completionTokens: integer("completion_tokens").notNull().default(0),
    totalTokens: integer("total_tokens").notNull().default(0),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
    index("idx_ai_usage_logs_user_created").on(t.userId, t.createdAt),
    index("idx_ai_usage_logs_feature").on(t.feature),
    pgPolicy("users can view their own ai usage logs", {
        for: "select",
        to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
    }),
]).enableRLS();

