import { db } from '../db/index.js';
import { timetable } from '../db/schema/index.js';
import { eq, and } from 'drizzle-orm';
import { NotFoundError } from '../lib/errors.js';

export const getAllTimetables = async () => {
    return await db.select().from(timetable);
}

export const getTimetableById = async (id: string, user_id: string) => {
    const result = await db.select().from(timetable)
        .where(and(
        eq(timetable.id, id),
        eq(timetable.user_id, user_id)        
        // ownership check
        ));
    if(result.length === 0) {
        throw new NotFoundError("Timetable not found.");
    }
    return result[0];
}

export const getTimetableByUserId = async (user_id: string) => {
    const result = await db.select().from(timetable)
        .where(eq(timetable.user_id, user_id));
    if(result.length === 0) {
        throw new NotFoundError("Timetable not found.");
    }
    return result[0];
}

export const updateTimetable = async (id: string, data: Partial<typeof timetable.$inferInsert>) => {
    const result = await db.update(timetable)
    .set({...data, updated_at: new Date().toISOString() })
    .where(eq(timetable.id, id))
    .returning()

    if(result.length === 0) {
        throw new NotFoundError("Timetable not found.");
    }

    return result[0];
}

export const deleteTimetable = async (id: string, user_id: string) => {
    const result = await db.delete(timetable)
        .where(and(
        eq(timetable.id, id),
        eq(timetable.user_id, user_id)        // ownership check
        ))
        .returning();
    if(result.length === 0) {
        throw new NotFoundError("Timetable not found.");
    }
    return result[0];
}

export const addTimetable = async (data: typeof timetable.$inferInsert) => {
    const result = await db.insert(timetable)
    .values(data)
    .returning()

    return result[0];
}