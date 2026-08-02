// Application-level invariant: exactly one of lineNumber or stepNumber must be set per row —
// never both, never neither. Enforced by service code in a later pass; no DB CHECK constraint
// is used here because this codebase has no established pattern of CHECK constraints.
import { pgTable, pgPolicy, uuid, integer, text, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { authenticatedRole } from "../users.js";
import { submissions } from "../conceptDiagnosis/submission.js";

export const reviewComments = pgTable("review_comments", {
    id: uuid().primaryKey().defaultRandom(),
    submissionId: uuid("submission_id").notNull().references(() => submissions.id, { onDelete: "cascade" }),
    // Set only for code submissions; null for math submissions
    lineNumber: integer("line_number"),
    // Set only for math submissions; null for code submissions
    stepNumber: integer("step_number"),
    comment: text("comment").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [
    pgPolicy("users can view their own review comments", {
        for: "select", to: authenticatedRole,
        using: sql`EXISTS (
            SELECT 1 FROM submissions
            JOIN problem_attempts ON problem_attempts.id = submissions.problem_attempt_id
            WHERE submissions.id = ${t.submissionId} AND problem_attempts.user_id = auth.uid()
        )`,
    }),
    // Known gap: no student insert/update/delete policies — deferred to the
    // AI write-back service pass.
]).enableRLS();
