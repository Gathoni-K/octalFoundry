import { pgTable, pgEnum, uuid, integer, boolean, timestamp, jsonb, foreignKey } from "drizzle-orm/pg-core";
import { users } from "./users.js";

export const debtLogStatusEnum = pgEnum('debt_log_status', ["accumulating", "penalty_triggered", "resolved"]);

export const debt_log = pgTable("debt_log", {
    id: uuid().defaultRandom().primaryKey().notNull(),
    user_id: uuid("user_id").notNull(),
    consecutive_skip_count: integer("consecutive_skip_count").notNull().default(0),
    holiday_mode_active: boolean("holiday_mode_active").notNull().default(false),
    triggered_penalty_at: timestamp("triggered_penalty_at", { mode: 'string' }),
    penalty_resolved_at: timestamp("penalty_resolved_at", { mode: 'string' }),
    session_ids: jsonb("session_ids").notNull().default([]),
    status: debtLogStatusEnum("status").notNull().default("accumulating"),
    created_at: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
    foreignKey({
        columns: [table.user_id],
        foreignColumns: [users.id],
        name: "debt_log_users_id_fkey",
    }).onDelete("cascade")
]);