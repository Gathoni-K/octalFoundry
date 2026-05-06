import { pgTable, pgEnum, uuid, timestamp } from "drizzle-orm/pg-core";

export const universityEnum = pgEnum('univeristy', ['private', 'public']);

export const university = pgTable("university", {
    id: uuid().defaultRandom().primaryKey().notNull(),
    semester_start: timestamp("semester_start", { mode: 'string' }).notNull(),
    semester_end: timestamp("semester_end", { mode: 'string' }).notNull(),
    holiday_start: timestamp("holiday_start", { mode: 'string' }).notNull(),
    holiday_end: timestamp("holiday_end", { mode: 'string' }).notNull(),
    is_public: universityEnum('university').notNull().default('public')
});