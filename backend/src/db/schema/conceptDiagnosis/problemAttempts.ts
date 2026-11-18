import { pgTable, pgEnum, pgPolicy, uuid, text, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { users, authenticatedRole } from "../users.js";
import { milestones } from "../roadmap/milestones.js";

export const attemptStatusEnum = pgEnum("attempt_status", ["in_progress", "resolved", "abandoned"]);

export const problemAttempts = pgTable("problem_attempts", {
    id: uuid().primaryKey().defaultRandom().notNull(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    milestoneId: uuid("milestone_id").references(() => milestones.id, { onDelete: "set null" }),
    problemStatement: text("problem_statement").notNull(),
    expectedAnswer: text("expected_answer").notNull(),
    sourceImagePath: text("source_image_path"),
    status: attemptStatusEnum("status").notNull().default("in_progress"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
    pgPolicy("users can view their own problem attempts", {
        for: "select", to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
    }),
    pgPolicy("users can insert their own problem attempts", {
        for: "insert", to: authenticatedRole,
        withCheck: sql`${t.userId} = auth.uid()`,
    }),
    pgPolicy("users can update their own problem attempts", {
        for: "update", to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
    }),
]).enableRLS();