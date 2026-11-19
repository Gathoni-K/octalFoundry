import { pgTable, pgPolicy, timestamp, uuid, text, jsonb, uniqueIndex } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { authenticatedRole, users } from "../users.js";

export const industryRecommendationCache = pgTable("industry_recommendation_cache", {
    id: uuid().primaryKey().defaultRandom().notNull(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    unitSignature: text("unit_signature").notNull(),
    recommendations: jsonb("recommendations").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
    uniqueIndex("industry_recommendation_cache_user_signature_unique").on(t.userId, t.unitSignature),
    pgPolicy("users can view their own recommendation cache", {
        for: "select",
        to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
    }),
    pgPolicy("users can insert their own recommendation cache", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${t.userId} = auth.uid()`,
    }),
    pgPolicy("users can update their own recommendation cache", {
        for: "update",
        to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
        withCheck: sql`${t.userId} = auth.uid()`,
    }),
    pgPolicy("users can delete their own recommendation cache", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
    }),
]).enableRLS();
