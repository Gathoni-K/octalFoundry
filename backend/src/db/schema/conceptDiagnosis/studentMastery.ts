import { pgTable, pgEnum, pgPolicy, uuid, text, integer, timestamp, unique } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { users, authenticatedRole } from "../users.js";
import { milestones } from "../roadmap/milestones.js";

export const misconceptionStatusEnum = pgEnum("misconception_status", ["active", "resolved"]);

export const studentMisconceptions = pgTable("student_misconceptions", {
    id: uuid().primaryKey().defaultRandom().notNull(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    milestoneId: uuid("milestone_id").notNull().references(() => milestones.id, { onDelete: "cascade" }),
    misconception: text("misconception").notNull(),
    frequency: integer("frequency").notNull().default(1),
    lastObservedAt: timestamp("last_observed_at", { withTimezone: true }).defaultNow().notNull(),
    status: misconceptionStatusEnum("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
    unique("student_misconceptions_user_milestone_misconception_unique")
        .on(t.userId, t.milestoneId, t.misconception),
    pgPolicy("users can view their own misconceptions", {
        for: "select",
        to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
    }),
    pgPolicy("users can insert their own misconceptions", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${t.userId} = auth.uid()`,
    }),
    pgPolicy("users can update their own misconceptions", {
        for: "update",
        to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
    }),
    pgPolicy("users can delete their own misconceptions", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
    }),
]).enableRLS();

