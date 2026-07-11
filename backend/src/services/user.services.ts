import { db } from '../db/client.js';
import { users } from '../db/schema/index.js';
import { eq } from 'drizzle-orm';
import { NotFoundError } from '../lib/errors.js';


export const getAllUsers = async () => {
    return await db.select().from(users);
}

export const getUserById = async (id: string) => {
    const result = await db.select().from(users)
    .where(eq(users.id, id));

    if(result.length === 0) {
        throw new NotFoundError("User not found.")
    }

    return result[0];
}

export const updateUser = async (id: string, data: Partial<typeof users.$inferInsert>) => {
    const result = await db.update(users)
    .set({...data, updated_at: new Date().toISOString() })
    .where(eq(users.id, id))
    .returning();

    if(result.length === 0) {
        throw new NotFoundError("User not found.");
    }

    return result[0];
}

export const deleteUser = async (id: string) => {
    const result = await db.delete(users)
    .where(eq(users.id, id))
    .returning()

    if(result.length === 0) {
        throw new NotFoundError("Record not found.")
    }

    return result[0];
}

export const getUserByEmail = async (email: string) => {
    const result = await db.select().from(users)
    .where(eq(users.email, email));

    if(result.length === 0) {
        throw new NotFoundError("User not found.")
    }

    return result[0];
}

export const createUser = async (data: typeof users.$inferInsert) => {
    const result = await db.insert(users)
    .values(data)
    .returning()

    return result[0];
}
