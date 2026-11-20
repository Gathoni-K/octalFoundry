import { pgTable, pgRole, pgPolicy, pgEnum, uuid, varchar, timestamp, boolean } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";

export const authenticatedRole = pgRole("authenticated").existing();
export const anonRole = pgRole("anon").existing();

export const roleEnum = pgEnum("role", ["student", "admin", "publicViewer"]);
export const calendarEnum = pgEnum("calendar", ["holiday", "school"]);

export const users = pgTable("users", {
    id: uuid().primaryKey().notNull(),
    displayName: varchar("display_name", { length: 100 }).notNull(),
    email: varchar({ length: 255 }).notNull().unique(),
    role: roleEnum("role").notNull().default("student"),
    calendarMode: calendarEnum("calendar").notNull().default("school"),
    hasOnboarded: boolean("has_onboarded").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "string" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "string" }).defaultNow().notNull(),
}, (t) => [
    pgPolicy("users can view their own full profile", {
        for: "select", to: authenticatedRole,
        using: sql`${t.id} = auth.uid()`,
    }),
    pgPolicy("users can update their own profile", {
        for: "update", to: authenticatedRole,
        using: sql`${t.id} = auth.uid()`,
        withCheck: sql`${t.id} = auth.uid()`,
    }),
    pgPolicy("users can delete their own profile", {
        for: "delete", to: authenticatedRole,
        using: sql`${t.id} = auth.uid()`,
    }),
]).enableRLS();