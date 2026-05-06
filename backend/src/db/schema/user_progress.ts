import { pgTable, pgEnum, uuid, timestamp, foreignKey } from "drizzle-orm/pg-core";
import { users } from "./users.js";
import { modules } from "./modules.js";
import { weeks } from "./weeks.js";

export const progressStatusEnum = pgEnum('progress_status', ["not_started", "in_progress", "completed"]);

export const user_progress = pgTable("user_progress", {
    id: uuid().defaultRandom().primaryKey().notNull(),
    user_id: uuid("user_id").notNull(),
    module_id: uuid("module_id"),
    week_id: uuid("week_id"),
    status: progressStatusEnum("status").notNull().default("not_started"),
    last_accessed_at: timestamp("last_accessed_at", { mode: 'string' }),
    completed_at: timestamp("completed_at", { mode: 'string' }),
    created_at: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
    foreignKey({
        columns: [table.user_id],
        foreignColumns: [users.id],
        name: "user_progress_users_id_fkey",
    }).onDelete("cascade"),
    foreignKey({
        columns: [table.module_id],
        foreignColumns: [modules.id],
        name: "user_progress_modules_id_fkey",
    }).onDelete("set null"),
    foreignKey({
        columns: [table.week_id],
        foreignColumns: [weeks.id],
        name: "user_progress_weeks_id_fkey",
    }).onDelete("set null"),
]);
