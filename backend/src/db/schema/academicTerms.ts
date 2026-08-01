import { pgTable, pgEnum, uuid, date } from "drizzle-orm/pg-core";

export const termTypeEnum = pgEnum("term_type", ["school", "holiday"]);

export const academicTerms = pgTable("academic_terms", {
    id: uuid().primaryKey().defaultRandom().notNull(),
    termType: termTypeEnum("term_type").notNull(),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
});