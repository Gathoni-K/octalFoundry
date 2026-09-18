
require('dotenv').config();
const { Client } = require('pg');

(async () => {
    for (const key of ['DATABASE_URL', 'DIRECT_URL']) {
        const url = process.env[key];
        if (!url) {
            console.log(`${key}: not set`);
            continue;
        }
        const client = new Client({ connectionString: url });
        try {
            await client.connect();
            const res = await client.query('select current_user, session_user');
            console.log(`${key}: OK`, res.rows);
        } catch (err) {
            console.log(`${key}: FAIL — ${err.message}`);
        } finally {
            await client.end().catch(() => { });
        }
    }
})();