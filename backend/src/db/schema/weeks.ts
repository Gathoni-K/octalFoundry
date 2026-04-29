import { pgTable, pgEnum, uuid, varchar, timestamp, boolean, integer, foreignKey } from "drizzle-orm/pg-core";
import { tracks } from "./tracks.js";


export const weekStatusEnum = pgEnum('week_status', ["locked", "active", "completed"]);

export const weeks = pgTable("weeks", {
    id: uuid().defaultRandom().primaryKey().notNull(),
    track_id: uuid("track_id").notNull(),
    week_number: integer("week_number").notNull(),
    title: varchar({ length: 100 }).notNull(),
    week_status: weekStatusEnum("week_status").notNull().default("locked"),
    is_committed: boolean("is_committed").default(false),
    created_at: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
    foreignKey({
        columns: [table.track_id],
        foreignColumns: [tracks.id],
        name: "weeks_tracks_id_fkey",
    }).onDelete("cascade")
]);