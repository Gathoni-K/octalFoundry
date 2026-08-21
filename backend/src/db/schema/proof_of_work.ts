// import { pgTable, pgEnum, uuid, text, integer, boolean, timestamp, foreignKey } from "drizzle-orm/pg-core";
// import { sessions } from "./sessions.js";
// import { users } from "./users.js";

// export const submissionTypeEnum = pgEnum('submission_type', ["code_snippet", "concept_summary", "github_commit"]);

// export const proof_of_work = pgTable("proof_of_work", {
//     id: uuid().defaultRandom().primaryKey().notNull(),
//     session_id: uuid("session_id").notNull(),
//     user_id: uuid("user_id").notNull(),
//     submission_type: submissionTypeEnum('submission_type').notNull().default("concept_summary"),
//     content: text("content"),
//     ai_feedback: text("ai_feedback"),
//     score: integer("score"),
//     passed: boolean("passed").notNull().default(false),
//     submitted_at: timestamp("submitted_at", { mode: 'string' }).defaultNow().notNull(),
//     created_at: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
//     updated_at: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
// }, (table) => [
//     foreignKey({
//         columns: [table.session_id],
//         foreignColumns: [sessions.id],
//         name: "proof_of_work_sessions_id_fkey",
//     }).onDelete("restrict"),
//     foreignKey({
//         columns: [table.user_id],
//         foreignColumns: [users.id],
//         name: "proof_of_work_users_id_fkey",
//     }).onDelete("cascade"),
// ]);