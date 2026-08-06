import { pgTable, pgPolicy, uuid, integer, text, timestamp, boolean } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { authenticatedRole } from "../users.js";
import { submissions } from "./submission.js";
// certaintyEnum is defined in ocrGenerator/timetableEntries.ts and maps to the existing
// "extraction_confidence" Postgres enum (values: "low", "medium", "high"). Importing it
// here rather than re-declaring avoids creating a duplicate DB type.
import { certaintyEnum } from "../ocrGenerator/timetableEntries.js";

export const mathSubmissionSteps = pgTable("math_submission_steps", {
    id: uuid().primaryKey().defaultRandom(),
    submissionId: uuid("submission_id").notNull().references(() => submissions.id, { onDelete: "cascade" }),
    stepNumber: integer("step_number").notNull(),
    // content holds the AI-transcribed text for this step — populated by the extraction
    // service in a later pass; the column is plain text with no application logic here.
    content: text("content").notNull(),
    // nullable — confidence is unknown until the AI extraction pass runs
    confidence: certaintyEnum("confidence"),
    // mirrors the confirmation-guardrail pattern on timetable_entries
    confirmed: boolean("confirmed").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow(),
}, (t) => [
    pgPolicy("users can view their own math submission steps", {
        for: "select", to: authenticatedRole,
        using: sql`EXISTS (
            SELECT 1 FROM submissions
            JOIN problem_attempts ON problem_attempts.id = submissions.problem_attempt_id
            WHERE submissions.id = ${t.submissionId} AND problem_attempts.user_id = auth.uid()
        )`,
    }),
    // Known gap: no student insert/update/delete policies — deferred to the AI
    // write-back service pass where this table will be populated.
]).enableRLS();
