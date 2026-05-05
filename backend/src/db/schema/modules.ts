import { pgTable, uuid, text, varchar, integer, timestamp, foreignKey } from "drizzle-orm/pg-core";
import { tracks } from "./tracks.js";

export const modules = pgTable("modules", {
    id: uuid().defaultRandom().primaryKey().notNull(),
    track_id: uuid("track_id").notNull(),
    name: varchar({ length: 100 }).notNull(),
    description: text("description"),
    order: integer("order").notNull().default(0),
    created_at: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
}, (table) => [
    foreignKey({
        columns: [table.track_id],
        foreignColumns: [tracks.id],
        name: "modules_tracks_id_fkey",
    }).onDelete("cascade")
]);
