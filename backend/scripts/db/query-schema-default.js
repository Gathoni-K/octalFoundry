import { db } from './src/db/client.js';
import { sql } from 'drizzle-orm';

async function query() {
    try {
        const columns = await db.execute(sql`
            SELECT column_name, column_default 
            FROM information_schema.columns 
            WHERE table_schema = 'public' AND table_name = 'users';
        `);
        console.log("Users Columns Default:", columns);
    } catch (e) {
        console.error("Error querying columns:", e);
    }
    process.exit(0);
}
query();
