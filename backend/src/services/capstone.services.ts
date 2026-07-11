import { eq } from "drizzle-orm";
import { db } from "../db/client.js";
import { capstones } from "../db/schema/index.js";

export const getCapstoneById = async (id: string) => {
    const [capstone] = await db.select().from(capstones).where(eq(capstones.id, id));
    return capstone;
};

export const getCapstoneByUserId = async (user_id: string) => {
    const [capstone] = await db.select().from(capstones).where(eq(capstones.user_id, user_id));
    return capstone;
};

export const createCapstone = async (data: typeof capstones.$inferInsert) => {
    const [newCapstone] = await db.insert(capstones).values(data).returning();
    return newCapstone;
};

export const freezeCapstone = async (user_id: string, debt_log_id: string, freeze_reason: string) => {
    const [frozen] = await db.update(capstones)
        .set({
            status: "frozen",
            frozen_at: new Date().toISOString(),
            debt_log_id,
            freeze_reason,
            unfrozen_at: null,
            makeup_session_id: null
        })
        .where(eq(capstones.user_id, user_id))
        .returning();
    return frozen;
};

export const unfreezeCapstone = async (user_id: string, makeup_session_id: string) => {
    const [unfrozen] = await db.update(capstones)
        .set({
            status: "unfrozen",
            unfrozen_at: new Date().toISOString(),
            makeup_session_id,
        })
        .where(eq(capstones.user_id, user_id))
        .returning();
    return unfrozen;
};
