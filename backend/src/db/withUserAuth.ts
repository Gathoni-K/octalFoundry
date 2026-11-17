import { db } from "./client.js";
import { sql } from "drizzle-orm";

/**
 * Executes database operations within an isolated transaction where PostgreSQL
 * role is set to 'authenticated' and Supabase auth context (auth.uid()) is set
 * to the provided userId.
 *
 * This guarantees that:
 * 1. auth.uid() resolves to the authenticated user ID in RLS policies and SECURITY INVOKER functions.
 * 2. PostgreSQL evaluates all statements with RLS enforced (not bypassed as superuser).
 */
export async function withUserAuth<T>(
    userId: string,
    callback: (tx: typeof db) => Promise<T>
): Promise<T> {
    return await db.transaction(async (tx) => {
        // Set Supabase JWT claims in session GUCs
        await tx.execute(sql`SELECT set_config('request.jwt.claims', ${JSON.stringify({ sub: userId })}, true)`);
        await tx.execute(sql`SELECT set_config('request.jwt.claim.sub', ${userId}, true)`);
        // Switch role from 'postgres' (superuser) to 'authenticated' to activate RLS
        await tx.execute(sql`SET LOCAL ROLE authenticated`);

        return await callback(tx as unknown as typeof db);
    });
}

