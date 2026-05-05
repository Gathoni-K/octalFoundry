import dotenv from 'dotenv';
dotenv.config();
import pg from 'pg';
const { Client } = pg;

const sql = `
-- 1. Enable RLS on all tables
ALTER TABLE tracks ENABLE ROW LEVEL SECURITY;
ALTER TABLE university ENABLE ROW LEVEL SECURITY;
ALTER TABLE weeks ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE capstones ENABLE ROW LEVEL SECURITY;
ALTER TABLE debt_log ENABLE ROW LEVEL SECURITY;
ALTER TABLE proof_of_work ENABLE ROW LEVEL SECURITY;
ALTER TABLE sessions ENABLE ROW LEVEL SECURITY;
ALTER TABLE timetable ENABLE ROW LEVEL SECURITY;
ALTER TABLE practicals ENABLE ROW LEVEL SECURITY;
ALTER TABLE timetable_blocks ENABLE ROW LEVEL SECURITY;

-- 2. Public / Reference Tables (Read-only for all, write restricted to service role)
CREATE POLICY "Allow public read access on tracks" ON tracks FOR SELECT USING (true);
CREATE POLICY "Allow public read access on university" ON university FOR SELECT USING (true);
CREATE POLICY "Allow public read access on weeks" ON weeks FOR SELECT USING (true);

-- 3. User-Scoped Tables (Users can only read/write their own data)
-- Users table
CREATE POLICY "Users can view own record" ON users FOR SELECT USING (id = auth.uid());
CREATE POLICY "Users can update own record" ON users FOR UPDATE USING (id = auth.uid());

-- Badges
CREATE POLICY "Users can manage own badges" ON badges FOR ALL USING (user_id = auth.uid());

-- Capstones
CREATE POLICY "Users can manage own capstones" ON capstones FOR ALL USING (user_id = auth.uid());

-- Debt Log
CREATE POLICY "Users can view own debt_log" ON debt_log FOR SELECT USING (user_id = auth.uid());

-- Proof of Work
CREATE POLICY "Users can manage own proof_of_work" ON proof_of_work FOR ALL USING (user_id = auth.uid());

-- Sessions
CREATE POLICY "Users can manage own sessions" ON sessions FOR ALL USING (user_id = auth.uid());

-- Timetable
CREATE POLICY "Users can manage own timetable" ON timetable FOR ALL USING (user_id = auth.uid());

-- 4. Deeply Nested Tables (Access via parent record)
-- Practicals (belongs to a session)
CREATE POLICY "Users can manage own practicals" ON practicals FOR ALL 
USING (session_id IN (SELECT id FROM sessions WHERE user_id = auth.uid()));

-- Timetable Blocks (belongs to a timetable)
CREATE POLICY "Users can manage own timetable_blocks" ON timetable_blocks FOR ALL 
USING (timetable_id IN (SELECT id FROM timetable WHERE user_id = auth.uid()));
`;

async function run() {
    const client = new Client({
        connectionString: process.env.DIRECT_URL
    });

    try {
        await client.connect();
        console.log('Connected to database. Executing RLS policies...');
        await client.query(sql);
        console.log('Successfully applied all RLS policies.');
    } catch (e) {
        console.error('Error executing SQL:', e);
    } finally {
        await client.end();
    }
}

run();
