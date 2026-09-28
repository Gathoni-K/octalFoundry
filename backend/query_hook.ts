import { db } from './src/db/client.js';
import { sql } from 'drizzle-orm';

async function query() {
    try {
        const hookDef = await db.execute(sql`
            SELECT pg_get_functiondef(p.oid) AS definition
            FROM pg_proc p
            JOIN pg_namespace n ON n.oid = p.pronamespace
            WHERE n.nspname = 'public' AND p.proname = 'custom_access_token_hook';
        `);
        console.log("--- HOOK DEFINITION ---");
        console.log(hookDef[0]?.definition || "Not found");
        
        const policies = await db.execute(sql`
            SELECT schemaname, tablename, policyname, qual, with_check
            FROM pg_policies
            WHERE qual::text ILIKE '%jwt%'
               OR with_check::text ILIKE '%jwt%'
               OR qual::text ILIKE '%role%'
               OR with_check::text ILIKE '%role%';
        `);
        console.log("--- POLICIES ---");
        console.log(JSON.stringify(policies, null, 2));

        const publicUsers = await db.execute(sql`
            SELECT id, email, role FROM public.users LIMIT 5;
        `);
        console.log("--- PUBLIC USERS ---");
        console.log(JSON.stringify(publicUsers, null, 2));

    } catch (e) {
        console.error("Error:", e);
    }
    process.exit(0);
}
query();
