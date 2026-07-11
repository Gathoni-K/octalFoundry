import { pgTable, uuid, integer, boolean, timestamp, jsonb, decimal, foreignKey } from "drizzle-orm/pg-core";
import { sessions } from "./sessions.js";

export const session_metrics = pgTable("session_metrics", {
    id: uuid().defaultRandom().primaryKey().notNull(),
    session_id: uuid("session_id").notNull(),
    hints_given_count: integer("hints_given_count").notNull().default(0),
    code_iterations_count: integer("code_iterations_count").notNull().default(0),
    resolved_independently: boolean("resolved_independently").notNull().default(false),
    time_to_resolution_seconds: integer("time_to_resolution_seconds"),
    coachability_index: decimal("coachability_index", { precision: 5, scale: 2 }),
    socratic_interactions: jsonb("socratic_interactions").notNull().default([]),
    created_at: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
    foreignKey({
        columns: [table.session_id],
        foreignColumns: [sessions.id],
        name: "session_metrics_session_id_fkey",
    }).onDelete("cascade"),
]);
