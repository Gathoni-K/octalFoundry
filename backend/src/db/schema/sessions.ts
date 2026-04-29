import { pgTable, pgEnum, uuid, text, time, integer, boolean, timestamp, foreignKey } from "drizzle-orm/pg-core";
import { users } from "./users.js";
import { weeks } from "./weeks.js";

export const sessionStatusEnum = pgEnum('session_status', ["scheduled", "postponed", "recovered", "completed"]);
export const calendarModeEnum = pgEnum('session_calendar_mode', ["school", "holiday"]);

export const sessions = pgTable("sessions", {
    id: uuid().defaultRandom().primaryKey().notNull(),
    user_id: uuid("user_id").notNull(),
    week_id: uuid("week_id").notNull(),
    calendar_mode: calendarModeEnum("calendar_mode").notNull(),
    session_status: sessionStatusEnum('session_status').notNull().default("scheduled"),
    is_compressed: boolean("is_compressed").notNull().default(false),
    scheduled_time: time("scheduled_time").notNull(),
    intro_video_url: text("intro_video_url"),
    duration_minutes: integer("duration_minutes").notNull(),
    created_at: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
    }, (table) => [
    foreignKey({
        columns: [table.user_id],
        foreignColumns: [users.id],
        name: "sessions_users_id_fkey",
    }).onDelete("cascade"),
    foreignKey({
        columns: [table.week_id],
        foreignColumns: [weeks.id],
        name: "sessions_week_id_fkey",
    }).onDelete("cascade"),
]);