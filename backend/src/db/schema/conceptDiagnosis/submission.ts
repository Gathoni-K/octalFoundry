import { pgTable, pgEnum, pgPolicy, uuid, text, integer, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { authenticatedRole } from "../users.js";
import { problemAttempts } from "./problemAttempts.js";

export const submissionTypeEnum = pgEnum("submission_type", ["code", "math"]);
export const languageEnum = pgEnum("language", [
    "javascript", "typescript", "python", "java", "php", "c", "cpp", "csharp",
]);
export const routeEnum = pgEnum("route", [
    "syntax_error", "runtime_error", "correct", "needs_diagnosis", "unparseable", "processing"
]);

export const submissions = pgTable("submissions", {
    id: uuid().primaryKey().defaultRandom().notNull(),
    problemAttemptId: uuid("problem_attempt_id").notNull()
    .references(() => problemAttempts.id, { onDelete: "cascade" }),
    attemptNumber: integer("attempt_number").notNull(),
    // content meaning differs by submissionType:
    //   • "code"  → the student's directly pasted source code text (always present)
    //   • "math"  → the full raw AI transcription of the submitted photo page;
    //               nullable because the photo arrives before the AI extraction runs.
    //               Per-step structured breakdown lives in math_submission_steps.
    content: text("content"),
    submissionType: submissionTypeEnum("submission_type").notNull(),
    language: languageEnum("language"),
    route: routeEnum("route").notNull(),
    sourceImagePath: text("source_image_path"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
    pgPolicy("users can view their own submissions", {
        for: "select", to: authenticatedRole,
        using: sql`EXISTS (SELECT 1 FROM problem_attempts WHERE problem_attempts.id = ${t.problemAttemptId} AND problem_attempts.user_id = auth.uid())`,
    }),
    pgPolicy("users can insert their own submissions", {
        for: "insert", to: authenticatedRole,
        withCheck: sql`EXISTS (SELECT 1 FROM problem_attempts WHERE problem_attempts.id = ${t.problemAttemptId} AND problem_attempts.user_id = auth.uid())`,
    }),
]).enableRLS();