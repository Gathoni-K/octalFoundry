import { pgTable, pgEnum, uuid, text, timestamp, foreignKey } from "drizzle-orm/pg-core";
import { users } from "./users.js";
import { tracks } from "./tracks.js";
import { debt_log } from "./debt_log.js";
import { sessions } from "./sessions.js";

export const capstoneStatusEnum = pgEnum('capstone_status', ["active", "frozen", "unfrozen", "completed"]);

export const capstones = pgTable("capstones", {
    id: uuid().defaultRandom().primaryKey().notNull(),
    user_id: uuid("user_id").notNull(),
    track_id: uuid("track_id").notNull(),
    status: capstoneStatusEnum("status").notNull().default("active"),
    frozen_at: timestamp("frozen_at", { mode: 'string' }),
    unfrozen_at: timestamp("unfrozen_at", { mode: 'string' }),
    freeze_reason: text("freeze_reason"),
    debt_log_id: uuid("debt_log_id"),
    makeup_session_id: uuid("makeup_session_id"),
    created_at: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
    foreignKey({
        columns: [table.user_id],
        foreignColumns: [users.id],
        name: "capstones_users_id_fkey",
    }).onDelete("cascade"),
    foreignKey({
        columns: [table.track_id],
        foreignColumns: [tracks.id],
        name: "capstones_tracks_id_fkey",
    }).onDelete("restrict"),
    foreignKey({
        columns: [table.debt_log_id],
        foreignColumns: [debt_log.id],
        name: "capstones_debt_log_id_fkey",
    }).onDelete("set null"),
    foreignKey({
        columns: [table.makeup_session_id],
        foreignColumns: [sessions.id],
        name: "capstones_makeup_session_id_fkey",
    }).onDelete("set null"),
]);