import postgres from 'postgres';
import fs from 'fs';
import dotenv from 'dotenv';
dotenv.config();

const sql = postgres(process.env.DIRECT_URL);
const migration = fs.readFileSync('src/migrations/0007_resources.sql', 'utf8');

async function run() {
    try {
        await sql.unsafe(migration);
        console.log('Migration successful');
    } catch (e) {
        console.error('Migration failed', e);
    } finally {
        process.exit(0);
    }
}
run();
