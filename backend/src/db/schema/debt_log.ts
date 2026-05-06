import { pgTable, pgEnum, uuid, real, timestamp, foreignKey } from "drizzle-orm/pg-core";
import { users } from "./users.js";
import { sessions } from "./sessions.js";

export const debtReasonEnum = pgEnum('debt_reason', ["postponed", "recovered", "compressed"]);

export const debt_log = pgTable("debt_log", {
    id: uuid().defaultRandom().primaryKey().notNull(),
    user_id: uuid("user_id").notNull(),
    session_id: uuid("session_id").notNull(),
    change: real("change").notNull(),              // +1, +0.5, or -0.5
    reason: debtReasonEnum("reason").notNull(),
    created_at: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
    }, (table) => [
    foreignKey({
        columns: [table.user_id],
        foreignColumns: [users.id],
        name: "debt_log_users_id_fkey",
    }).onDelete("cascade"),
    foreignKey({
        columns: [table.session_id],
        foreignColumns: [sessions.id],
        name: "debt_log_sessions_id_fkey",
    }).onDelete("cascade"),
]);