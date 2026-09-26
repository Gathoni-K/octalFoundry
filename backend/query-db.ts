import { db } from './src/db/client.js';
import { sql } from 'drizzle-orm';

async function query() {
    try {
        const authUsers = await db.execute(sql`select id, email from auth.users order by created_at desc limit 10;`);
        console.log("auth.users:", authUsers);
    } catch (e) {
        console.error("Error querying auth.users:", e);
    }
    
    try {
        const publicUsers = await db.execute(sql`select * from users order by "createdAt" desc limit 10;`);
        console.log("public.users:", publicUsers);
    } catch (e) {
        console.error("Error querying public.users:", e);
    }
    process.exit(0);
}
query();
