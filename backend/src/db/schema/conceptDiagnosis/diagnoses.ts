import { pgTable, pgEnum, pgPolicy, uuid, text, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { authenticatedRole } from "../users.js";
import { problemAttempts } from "./problemAttempts.js";
import { submissions } from "./submission.js";

export const confidenceEnum = pgEnum("confidence", ["low", "medium", "high"]);

export const diagnoses = pgTable("diagnoses", {
    id: uuid().primaryKey().defaultRandom().notNull(),
    problemAttemptId: uuid("problem_attempt_id").notNull()
    .references(() => problemAttempts.id, { onDelete: "cascade" }),
    submissionId: uuid("submission_id").notNull()
    .references(() => submissions.id, { onDelete: "cascade" }),
    misconception: text("misconception").notNull(),
    confidence: confidenceEnum("confidence").notNull(),
    evidence: text("evidence").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
    pgPolicy("users can view their own diagnoses", {
        for: "select", to: authenticatedRole,
        using: sql`EXISTS (SELECT 1 FROM problem_attempts WHERE problem_attempts.id = ${t.problemAttemptId} AND problem_attempts.user_id = auth.uid())`,
    }),
]).enableRLS();