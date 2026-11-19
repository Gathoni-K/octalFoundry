import { pgTable, pgEnum, pgPolicy, uuid, text, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { authenticatedRole, users } from "../users.js";

export const ocrTimetableStatusEnum = pgEnum("ocr_timetable_status", ["processing", "active", "failed"]);

export const timetables = pgTable("timetables", {
    id: uuid().primaryKey().defaultRandom().notNull(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    status: ocrTimetableStatusEnum("status").notNull().default("processing"),
    sourceImagePath: text("source_image_path").notNull(),
    academicTerm: text("academic_term"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
    pgPolicy("users can view their own timetables", {
        for: "select", to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
    }),
    pgPolicy("users can insert their own timetables", {
        for: "insert", to: authenticatedRole,
        withCheck: sql`${t.userId} = auth.uid()`,
    }),
]).enableRLS();