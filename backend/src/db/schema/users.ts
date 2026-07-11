import { pgTable, pgRole, pgPolicy, pgEnum, uuid, varchar, timestamp, boolean, real, integer, foreignKey } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { university } from "./university.js";

export const authenticatedRole = pgRole("authenticated").existing();
export const anonRole = pgRole("anon").existing();

export const roleEnum = pgEnum('role', ['student', 'admin', 'publicViewer']);
export const calendarEnum = pgEnum('calendar', ['holiday', 'school']);
export const attachmentEnum = pgEnum('attachment_status', ['none', 'active', 'completed']);

export const users = pgTable("users", {
    id: uuid().primaryKey().notNull(),                                            
    displayName: varchar("display_name", { length: 100 }).notNull(),
    email: varchar({ length: 255 }).notNull().unique(),
    university_id: uuid("university_id").notNull(),
    role: roleEnum('role').notNull().default('student'),
    calendar_mode: calendarEnum('calendar').notNull().default('school'),
    mode_override: calendarEnum('mode_override'),                                 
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

    pgPolicy("users can view their own full profile", {
        for: "select",
        to: authenticatedRole,
        using: sql`${t.id} = auth.uid()`,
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
]).enableRLS();