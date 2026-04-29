import { pgTable, uuid, text, varchar, integer, timestamp  } from "drizzle-orm/pg-core";

export const tracks = pgTable("tracks", {
    id: uuid().defaultRandom().primaryKey().notNull(),
    name: varchar({ length: 100 }).notNull(),
    description: text("description"),
    total_weeks: integer("total_weeks").notNull(),
    created_at: timestamp("created_at", { mode: 'string' }).defaultNow().notNull(),
    updated_at: timestamp("updated_at", { mode: 'string' }).defaultNow().notNull(),
})