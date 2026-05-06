import { pgTable, pgEnum, uuid, varchar, time, timestamp, foreignKey } from "drizzle-orm/pg-core";
import { timetable } from "./timetable.js";

export const blockTypeEnum = pgEnum('block_type', ["class", "free"]);

export const timetable_blocks = pgTable("timetable_blocks", {
    id: uuid().defaultRandom().primaryKey().notNull(),
    timetable_id: uuid("timetable_id").notNull(),
    day_of_week: varchar({ length: 20 }).notNull(),
    start_time: time("start_time").notNull(),
    end_time: time("end_time").notNull(),
    block_type: blockTypeEnum("block_type").notNull().default("class"),
    unit_name: varchar({ length: 100 }),
    created_at: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
    foreignKey({
        columns: [table.timetable_id],
        foreignColumns: [timetable.id],
        name: "timetable_blocks_timetable_id_fkey",
    }).onDelete("cascade")
    // if a timetable is deleted so are its blocks
]);