import { db } from './src/db/client.js';
import { sql } from 'drizzle-orm';

async function query() {
    try {
        const triggers = await db.execute(sql`SELECT trigger_name, event_object_table, event_manipulation, action_statement FROM information_schema.triggers WHERE trigger_name = 'on_auth_user_created';`);
        console.log("Triggers details:", triggers);
    } catch (e) {
        console.error("Error querying triggers:", e);
    }
    process.exit(0);
}
query();
