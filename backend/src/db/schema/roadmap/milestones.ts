import { pgTable, pgEnum, pgPolicy, text, varchar, uuid, integer, timestamp, jsonb, index } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { roadmap } from "./roadmap.js";
import { authenticatedRole } from "../users.js";

export const progressEnum = pgEnum("progress", ["notStarted", "inProgress", "completed"]);

export const milestones = pgTable("milestones", {
    id: uuid().primaryKey().defaultRandom().notNull(),
    roadmapId: uuid("roadmap_id").notNull().references(() => roadmap.id, { onDelete: "cascade" }),
    progress: progressEnum("progress").notNull().default("notStarted"),
    title: varchar("title", { length: 100 }).notNull(),
    description: text("description").notNull(),
    order: integer("order").notNull(),
    category: text("category"),
    tools: jsonb("tools").$type<string[]>().default([]),
    projectIdea: text("project_idea"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
    index("idx_milestones_roadmap_id").on(t.roadmapId),
    pgPolicy("users can view their own milestones", {
        for: "select",
        to: authenticatedRole,
        using: sql`EXISTS (SELECT 1 FROM roadmap WHERE roadmap.id = ${t.roadmapId} AND roadmap.user_id = auth.uid())`,
    }),
    pgPolicy("users can insert their own milestones", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`EXISTS (SELECT 1 FROM roadmap WHERE roadmap.id = ${t.roadmapId} AND roadmap.user_id = auth.uid())`,
    }),
    pgPolicy("users can update their own milestones", {
        for: "update",
        to: authenticatedRole,
        using: sql`EXISTS (SELECT 1 FROM roadmap WHERE roadmap.id = ${t.roadmapId} AND roadmap.user_id = auth.uid())`,
    }),
    pgPolicy("users can delete their own milestones", {
        for: "delete",
        to: authenticatedRole,
        using: sql`EXISTS (SELECT 1 FROM roadmap WHERE roadmap.id = ${t.roadmapId} AND roadmap.user_id = auth.uid())`,
    }),
]).enableRLS();

