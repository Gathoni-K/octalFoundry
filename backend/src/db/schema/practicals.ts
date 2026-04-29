import { pgTable,  uuid, text,timestamp, boolean, foreignKey } from "drizzle-orm/pg-core";
import { sessions } from "./sessions.js";

export const practicals = pgTable("practicals", {
    id: uuid().defaultRandom().primaryKey().notNull(),
    session_id: uuid("session_id").notNull(),
    instructions: text("instructions"),
    submission_content: text("submission_content"),
    passed: boolean("passed").default(false).notNull(),
    ai_feedback: text("ai_feedback"),
    created_at: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
    foreignKey({
        columns: [table.session_id],
        foreignColumns: [sessions.id],
        name: "sessions_practicals_id_fkey",
    }).onDelete("cascade")
]);