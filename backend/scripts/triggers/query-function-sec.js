import { db } from './src/db/client.js';
import { sql } from 'drizzle-orm';

async function query() {
    try {
        const result = await db.execute(sql`
            SELECT prosrc, prosecdef 
            FROM pg_proc 
            WHERE proname = 'handle_new_user';
        `);
        console.log("Function definition:", result);
    } catch (e) {
        console.error("Error querying function:", e);
    }
    process.exit(0);
}
query();
