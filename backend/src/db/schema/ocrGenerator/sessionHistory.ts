import { pgTable, uuid, timestamp, jsonb } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { users, authenticatedRole } from "../users.js";
import { timetableSessions } from "./timetableSessions.js";
import { pgPolicy } from "drizzle-orm/pg-core";

export const sessionHistory = pgTable("session_history", {
    id: uuid().primaryKey().defaultRandom().notNull(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    sessionId: uuid("session_id").notNull().references(() => timetableSessions.id, { onDelete: "cascade" }),
    changedFields: jsonb("changed_fields").notNull(),
    createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [
    pgPolicy("users can view own session_history", {
        for: "select", to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
    }),
]).enableRLS();

