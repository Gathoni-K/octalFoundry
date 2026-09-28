import { db } from './src/db/client.js';
import { sql } from 'drizzle-orm';

async function query() {
    try {
        const publicUsers = await db.execute(sql`select id, email, created_at from users order by created_at desc limit 10;`);
        console.log("public.users:", publicUsers);
    } catch (e) {
        console.error("Error querying public.users:", e);
    }
    process.exit(0);
}
query();
