import { eq } from "drizzle-orm";
import { db } from "../db/client.js";
import { timetable } from "../db/schema/index.js";

export const createTimetable = async (data: typeof timetable.$inferInsert) => {
    const [newTimetable] = await db.insert(timetable).values(data).returning();
    return newTimetable;
};

export const getTimetableById = async (id: string) => {
    const [record] = await db.select().from(timetable).where(eq(timetable.id, id));
    return record;
};

export const getTimetablesByUser = async (user_id: string) => {
    return await db.select().from(timetable).where(eq(timetable.user_id, user_id));
};

export const updateTimetable = async (id: string, data: Partial<typeof timetable.$inferInsert>) => {
    const [updated] = await db.update(timetable).set(data).where(eq(timetable.id, id)).returning();
    return updated;
};

export const deleteTimetable = async (id: string) => {
    const [deleted] = await db.delete(timetable).where(eq(timetable.id, id)).returning();
    return deleted;
};
