import { pgTable, pgEnum, pgPolicy, uuid, text, time, timestamp, boolean } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { authenticatedRole } from "../users.js";
import { timetables } from "./timetable.js";
import { roadmap } from "../roadmap/roadmap.js";

export const dayOfWeekEnum = pgEnum("day_of_week", [
    "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday",
]);
export const certaintyEnum = pgEnum("extraction_confidence", ["low", "medium", "high"]);
export const moduleTypeEnum = pgEnum("module_type", ["lecture", "lab", "seminar", "other"]);
export const matchStatusEnum = pgEnum("match_status", ["unmatched", "auto_matched", "student_confirmed", "new_roadmap_created"]);

export const timetableEntries = pgTable("timetable_entries", {
    id: uuid().primaryKey().defaultRandom().notNull(),
    timetableId: uuid("timetable_id").notNull().references(() => timetables.id, { onDelete: "cascade" }),
    dayOfWeek: dayOfWeekEnum("day_of_week").notNull(),
    startTime: time("start_time").notNull(),
    endTime: time("end_time").notNull(),
    unitName: text("unit_name").notNull(),
    location: text("location"),
    instructor: text("instructor"),
    matchConfidence: certaintyEnum("match_confidence"),
    matchStatus: matchStatusEnum("match_status").notNull().default("unmatched"),
    roadmapId: uuid("roadmap_id").references(() => roadmap.id, { onDelete: "set null" }), 
    moduleType: moduleTypeEnum("module_type").notNull(),
    certainty: certaintyEnum("confidence").notNull(),
    confirmed: boolean("confirmed").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
    pgPolicy("users can view their own timetable entries", {
        for: "select", to: authenticatedRole,
        using: sql`EXISTS (SELECT 1 FROM timetables WHERE timetables.id = ${t.timetableId} AND timetables.user_id = auth.uid())`,
    }),
    pgPolicy("users can insert their own timetable entries", {
        for: "insert", to: authenticatedRole,
        withCheck: sql`EXISTS (SELECT 1 FROM timetables WHERE timetables.id = ${t.timetableId} AND timetables.user_id = auth.uid())`,
    }),
    pgPolicy("users can update their own timetable entries", {
        for: "update", to: authenticatedRole,
        using: sql`EXISTS (SELECT 1 FROM timetables WHERE timetables.id = ${t.timetableId} AND timetables.user_id = auth.uid())`,
    }),
]).enableRLS();