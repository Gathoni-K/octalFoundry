import { pgTable, pgEnum, uuid, text, boolean, timestamp, integer } from "drizzle-orm/pg-core";
import { users } from "./users.js";

export const sessionTypeEnum = pgEnum('session_type', ['concept_sync', 'foundry_sprint']);
export const timetableStatusEnum = pgEnum('timetable_status', ['scheduled', 'completed', 'skipped', 'cancelled']);

export const timetable = pgTable("timetable", {
    id: uuid().defaultRandom().primaryKey().notNull(),
    user_id: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    session_type: sessionTypeEnum('session_type').notNull(),
    duration_minutes: integer("duration_minutes").notNull(),
    is_optional: boolean("is_optional").notNull(),
    scheduled_for: timestamp("scheduled_for", { mode: 'string' }).notNull(),
    status: timetableStatusEnum('status').notNull().default('scheduled'),
    created_at: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
});