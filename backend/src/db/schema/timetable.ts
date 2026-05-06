import { pgTable, pgEnum, uuid, text, boolean, timestamp } from "drizzle-orm/pg-core";
import { users } from "./users.js";

export const ocrStatusEnum = pgEnum('ocr_status', ['pending', 'processed', 'failed']);

export const timetable = pgTable("timetable", {
    id: uuid().defaultRandom().primaryKey().notNull(),
    user_id: uuid("user_id").notNull().references(() => users.id, { onDelete: "restrict" }),
    raw_file_url: text("raw_file_url").notNull(),
    ocr_status: ocrStatusEnum('ocr_status').notNull().default('pending'),
    confirmed: boolean("confirmed").notNull().default(false),
    created_at: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
    });