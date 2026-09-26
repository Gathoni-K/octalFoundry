import { db } from './src/db/client.js';
import { sql } from 'drizzle-orm';

async function query() {
    try {
        const result = await db.execute(sql`
            SELECT tgname, tgenabled, tgrelid::regclass 
            FROM pg_trigger 
            WHERE tgname = 'on_auth_user_created';
        `);
        console.log("Trigger enabled:", result);
    } catch (e) {
        console.error("Error querying trigger:", e);
    }
    process.exit(0);
}
query();
