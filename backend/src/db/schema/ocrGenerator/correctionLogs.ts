import { pgTable, uuid, text, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { users, authenticatedRole } from "../users.js";
import { timetableSessions } from "./timetableSessions.js";
import { pgPolicy } from "drizzle-orm/pg-core";

export const correctionLogs = pgTable("correction_logs", {
    id: uuid().primaryKey().defaultRandom().notNull(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    sessionId: uuid("session_id").notNull().references(() => timetableSessions.id, { onDelete: "cascade" }),
    field: text("field").notNull(),
    originalValue: text("original_value"),
    correctedValue: text("corrected_value"),
    aiConfidence: text("ai_confidence"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [
    pgPolicy("users can view own correction_logs", {
        for: "select", to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
    }),
]).enableRLS();

