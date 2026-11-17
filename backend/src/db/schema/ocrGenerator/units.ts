import { pgTable, uuid, text, timestamp, unique } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { users, authenticatedRole } from "../users.js";
import { pgPolicy } from "drizzle-orm/pg-core";

export const units = pgTable("units", {
    id: uuid().primaryKey().defaultRandom().notNull(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    code: text("code"),
    name: text("name").notNull(),
    color: text("color"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => [
    unique("units_user_name_unique").on(t.userId, t.name),
    pgPolicy("users can view own units", {
        for: "select", to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
    }),
    pgPolicy("users can insert own units", {
        for: "insert", to: authenticatedRole,
        withCheck: sql`${t.userId} = auth.uid()`,
    }),
    pgPolicy("users can update own units", {
        for: "update", to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
        withCheck: sql`${t.userId} = auth.uid()`,
    }),
    pgPolicy("users can delete own units", {
        for: "delete", to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
    }),
]).enableRLS();

