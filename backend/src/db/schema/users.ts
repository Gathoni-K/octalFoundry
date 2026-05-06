import { pgTable, pgEnum, uuid, text, varchar, timestamp, boolean, real, integer, foreignKey } from "drizzle-orm/pg-core";
import { university } from "./university.js";

export const roleEnum = pgEnum('role', ['student', 'admin', 'publicViewer']);
export const calendarEnum = pgEnum('calendar', ['holiday', 'school']);
export const attachmentEnum = pgEnum('attachment_status', ['none', 'active', 'completed']);

export const users = pgTable("users", {
    id: uuid().defaultRandom().primaryKey().notNull(),
    name: varchar({ length: 100 }).notNull(),
    email: varchar({ length: 100 }).notNull().unique(),
    password_hash: text("password_hash"),                                         // nullable for OAuth users
    university_id: uuid("university_id").notNull(),
    role: roleEnum('role').notNull().default('student'),
    calendar_mode: calendarEnum('calendar').notNull().default('school'),
    mode_override: calendarEnum('mode_override'),                                 // null means no override
    attachment_status: attachmentEnum('attachment_status').notNull().default('none'),
    debt_days: real("debt_days").notNull().default(0.0),
    capstone_frozen: boolean("capstone_frozen").notNull().default(false),
    current_week: integer("current_week").notNull().default(1),
    timetable_uploaded: boolean("timetable_uploaded").notNull().default(false),
    created_at: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
    foreignKey({
        columns: [table.university_id],
        foreignColumns: [university.id],
        name: "users_university_id_fkey",
    }).onDelete("restrict")
]);