import { pgTable, pgRole, pgPolicy, pgEnum, uuid, text, varchar, timestamp, boolean, real, integer, foreignKey } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { university } from "./university.js";

export const authenticatedRole = pgRole("authenticated").existing();
export const anonRole = pgRole("anon").existing();

export const roleEnum = pgEnum('role', ['student', 'admin', 'publicViewer']);
export const calendarEnum = pgEnum('calendar', ['holiday', 'school']);
export const attachmentEnum = pgEnum('attachment_status', ['none', 'active', 'completed']);

export const users = pgTable("users", {
    id: uuid().primaryKey().notNull(),                                            // must equal auth.uid() — set explicitly at signup, no defaultRandom()
    email: varchar({ length: 255 }).notNull().unique(),
    displayName: varchar("display_name", { length: 100 }),
    university_id: uuid("university_id").notNull(),
    role: roleEnum('role').notNull().default('student'),
    calendar_mode: calendarEnum('calendar').notNull().default('school'),
    mode_override: calendarEnum('mode_override'),                                 // null means no override
    attachment_status: attachmentEnum('attachment_status').notNull().default('none'),
    debt_days: real("debt_days").notNull().default(0.0),
    capstone_frozen: boolean("capstone_frozen").notNull().default(false),
    current_week: integer("current_week").notNull().default(1),
    timetable_uploaded: boolean("timetable_uploaded").notNull().default(false),
    created_at: timestamp("created_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { withTimezone: true, mode: 'string' }).defaultNow().notNull(),
}, (t) => [
    foreignKey({
        columns: [t.university_id],
        foreignColumns: [university.id],
        name: "users_university_id_fkey",
    }).onDelete("restrict"),

    pgPolicy("anyone can view public profile fields", {
        for: "select",
        to: "public",
        using: sql`true`,
    }),
    pgPolicy("users can update their own profile", {
        for: "update",
        to: authenticatedRole,
        using: sql`${t.id} = auth.uid()`,
        withCheck: sql`${t.id} = auth.uid()`,
    }),
    pgPolicy("users can delete their own profile", {
        for: "delete",
        to: authenticatedRole,
        using: sql`${t.id} = auth.uid()`,
    }),
    pgPolicy("users can insert their own profile", {
        for: "insert",
        to: authenticatedRole,
        withCheck: sql`${t.id} = auth.uid()`,
    }),
]).enableRLS();