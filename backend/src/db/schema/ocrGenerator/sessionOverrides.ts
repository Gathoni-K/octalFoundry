import { pgTable, pgEnum, uuid, text, time, date, timestamp, unique, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { users, authenticatedRole } from "../users.js";
import { timetableSessions } from "./timetableSessions.js";
import { units } from "./units.js";
import { pgPolicy } from "drizzle-orm/pg-core";

export const sessionOverrideTypeEnum = pgEnum("session_override_type", ["moved", "venue_changed", "cancelled", "extra"]);

export const sessionOverrides = pgTable("session_overrides", {
    id: uuid().primaryKey().defaultRandom().notNull(),
    sessionId: uuid("session_id").references(() => timetableSessions.id, { onDelete: "cascade" }),
    unitId: uuid("unit_id").references(() => units.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    appliesOn: date("applies_on").notNull(),
    type: sessionOverrideTypeEnum("type").notNull(),
    newDate: date("new_date"),
    newStartTime: time("new_start_time"),
    newEndTime: time("new_end_time"),
    newVenue: text("new_venue"),
    note: text("note"),
    createdAt: timestamp("created_at").defaultNow().notNull(),
}, (t) => [
    unique("session_overrides_session_date_unique").on(t.sessionId, t.appliesOn),
    check("session_overrides_extra_check", sql`(${t.type} = 'extra' AND ${t.unitId} IS NOT NULL) OR (${t.type} != 'extra' AND ${t.sessionId} IS NOT NULL)`),
    check("session_overrides_time_check", sql`${t.newStartTime} IS NULL OR ${t.newEndTime} IS NULL OR ${t.newEndTime} > ${t.newStartTime}`),
    pgPolicy("users can view own session_overrides", {
        for: "select", to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
    }),
    pgPolicy("users can insert own session_overrides", {
        for: "insert", to: authenticatedRole,
        withCheck: sql`${t.userId} = auth.uid() AND (${t.sessionId} IS NULL OR EXISTS (SELECT 1 FROM timetable_sessions s WHERE s.id = ${t.sessionId} AND s.user_id = auth.uid())) AND (${t.unitId} IS NULL OR EXISTS (SELECT 1 FROM units u WHERE u.id = ${t.unitId} AND u.user_id = auth.uid()))`,
    }),
    pgPolicy("users can update own session_overrides", {
        for: "update", to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
        withCheck: sql`${t.userId} = auth.uid() AND (${t.sessionId} IS NULL OR EXISTS (SELECT 1 FROM timetable_sessions s WHERE s.id = ${t.sessionId} AND s.user_id = auth.uid())) AND (${t.unitId} IS NULL OR EXISTS (SELECT 1 FROM units u WHERE u.id = ${t.unitId} AND u.user_id = auth.uid()))`,
    }),
    pgPolicy("users can delete own session_overrides", {
        for: "delete", to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
    }),
]).enableRLS();

