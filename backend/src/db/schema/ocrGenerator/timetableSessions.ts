import { pgTable, pgEnum, uuid, text, time, timestamp, boolean, jsonb, check } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { users, authenticatedRole } from "../users.js";
import { timetables } from "./timetable.js";
import { timetableEntries, dayOfWeekEnum } from "./timetableEntries.js";
import { roadmap } from "../roadmap/roadmap.js";
import { units } from "./units.js";
import { pgPolicy } from "drizzle-orm/pg-core";

export const sessionCategoryEnum = pgEnum("session_category", ["lecture", "tutorial", "lab", "seminar", "other"]);
export const sessionReviewStatusEnum = pgEnum("session_review_status", ["needs_review", "confirmed", "edited"]);
export const sessionSourceEnum = pgEnum("session_source", ["ai", "manual"]);

export const timetableSessions = pgTable("timetable_sessions", {
    id: uuid().primaryKey().defaultRandom().notNull(),
    unitId: uuid("unit_id").notNull().references(() => units.id, { onDelete: "cascade" }),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    timetableId: uuid("timetable_id").references(() => timetables.id, { onDelete: "set null" }),
    legacyEntryId: uuid("legacy_entry_id").unique().references(() => timetableEntries.id, { onDelete: "set null" }),
    roadmapId: uuid("roadmap_id").references(() => roadmap.id, { onDelete: "set null" }),
    dayOfWeek: dayOfWeekEnum("day_of_week").notNull(),
    startTime: time("start_time").notNull(),
    endTime: time("end_time").notNull(),
    venue: text("venue"),
    instructor: text("instructor"),
    category: sessionCategoryEnum("category").notNull().default("other"),
    fieldConfidence: jsonb("field_confidence").notNull().default({}),
    reviewStatus: sessionReviewStatusEnum("review_status").notNull().default("needs_review"),
    source: sessionSourceEnum("source").notNull().default("ai"),
    originalValues: jsonb("original_values").notNull().default({}),
    isActive: boolean("is_active").notNull().default(true),
    userEdited: boolean("user_edited").notNull().default(false),
    createdAt: timestamp("created_at").defaultNow().notNull(),
    updatedAt: timestamp("updated_at").defaultNow().notNull(),
}, (t) => [
    check("timetable_sessions_time_check", sql`${t.endTime} > ${t.startTime}`),
    pgPolicy("users can view own timetable_sessions", {
        for: "select", to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
    }),
    pgPolicy("users can insert own timetable_sessions", {
        for: "insert", to: authenticatedRole,
        withCheck: sql`${t.userId} = auth.uid() AND EXISTS (SELECT 1 FROM units u WHERE u.id = ${t.unitId} AND u.user_id = auth.uid())`,
    }),
    pgPolicy("users can update own timetable_sessions", {
        for: "update", to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
        withCheck: sql`${t.userId} = auth.uid() AND EXISTS (SELECT 1 FROM units u WHERE u.id = ${t.unitId} AND u.user_id = auth.uid())`,
    }),
    pgPolicy("users can delete own timetable_sessions", {
        for: "delete", to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
    }),
]).enableRLS();

