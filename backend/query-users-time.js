import { db } from './src/db/client.js';
import { sql } from 'drizzle-orm';

async function query() {
    try {
        const users = await db.execute(sql`SELECT id, email, created_at FROM auth.users ORDER BY created_at DESC LIMIT 5;`);
        console.log("Auth Users:", users);
    } catch (e) {
        console.error("Error querying users:", e);
    }
    process.exit(0);
}
query();
