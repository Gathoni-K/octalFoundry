import { pgTable, pgEnum, varchar, pgPolicy, timestamp, integer, uuid, index } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { authenticatedRole, users } from "../users.js";

export const statusEnum = pgEnum("status", ["generating", "active", "archived", "failed"]);
export const roadmapTypeEnum = pgEnum("roadmap_type", ["academic", "industry"]);

export const roadmap = pgTable("roadmap", {
    id: uuid().primaryKey().defaultRandom().notNull(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    type: roadmapTypeEnum("type").notNull().default("academic"),
    status: statusEnum("status").notNull().default("generating"),
    topic: varchar("topic", { length: 100 }),
    stepCount: integer("step_count"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
    index("idx_roadmap_user_id").on(t.userId),
    index("idx_roadmap_user_status_type").on(t.userId, t.status, t.type),
    pgPolicy("users can view their own roadmaps", {
        for: "select",
        to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
    }),
    pgPolicy("users can insert their own roadmaps", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${t.userId} = auth.uid()`,
    }),
    pgPolicy("users can update their own roadmaps", {
        for: "update",
        to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
        withCheck: sql`${t.userId} = auth.uid()`,
    }),
    pgPolicy("users can delete their own roadmaps", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
    }),
]).enableRLS();