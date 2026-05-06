-- 1. Enable RLS on all tables
ALTER TABLE "tracks" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "university" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "weeks" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "badges" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "capstones" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "debt_log" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "proof_of_work" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sessions" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "timetable" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "practicals" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "timetable_blocks" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "modules" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "user_progress" ENABLE ROW LEVEL SECURITY;

-- 2. Public / Reference Tables
DROP POLICY IF EXISTS "Allow public read access on tracks" ON "tracks";
CREATE POLICY "Allow public read access on tracks" ON "tracks" FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public read access on university" ON "university";
CREATE POLICY "Allow public read access on university" ON "university" FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public read access on weeks" ON "weeks";
CREATE POLICY "Allow public read access on weeks" ON "weeks" FOR SELECT USING (true);

DROP POLICY IF EXISTS "Allow public read access on modules" ON "modules";
CREATE POLICY "Allow public read access on modules" ON "modules" FOR SELECT USING (true);

-- 3. User-Scoped Tables
-- Users
DROP POLICY IF EXISTS "Users can view own record" ON "users";
CREATE POLICY "Users can view own record" ON "users" FOR SELECT USING (id = auth.uid());

DROP POLICY IF EXISTS "Users can update own record" ON "users";
CREATE POLICY "Users can update own record" ON "users" FOR UPDATE USING (id = auth.uid());

-- User Progress
DROP POLICY IF EXISTS "Users can manage own user_progress" ON "user_progress";
CREATE POLICY "Users can manage own user_progress" ON "user_progress" FOR ALL USING (user_id = auth.uid());

-- Badges
DROP POLICY IF EXISTS "Users can manage own badges" ON "badges";
CREATE POLICY "Users can manage own badges" ON "badges" FOR ALL USING (user_id = auth.uid());

-- Capstones
DROP POLICY IF EXISTS "Users can manage own capstones" ON "capstones";
CREATE POLICY "Users can manage own capstones" ON "capstones" FOR ALL USING (user_id = auth.uid());

-- Debt Log (Select Only)
DROP POLICY IF EXISTS "Users can view own debt_log" ON "debt_log";
CREATE POLICY "Users can view own debt_log" ON "debt_log" FOR SELECT USING (user_id = auth.uid());

-- Proof of Work
DROP POLICY IF EXISTS "Users can manage own proof_of_work" ON "proof_of_work";
CREATE POLICY "Users can manage own proof_of_work" ON "proof_of_work" FOR ALL USING (user_id = auth.uid());

-- Sessions
DROP POLICY IF EXISTS "Users can manage own sessions" ON "sessions";
CREATE POLICY "Users can manage own sessions" ON "sessions" FOR ALL USING (user_id = auth.uid());

-- Timetable
DROP POLICY IF EXISTS "Users can manage own timetable" ON "timetable";
CREATE POLICY "Users can manage own timetable" ON "timetable" FOR ALL USING (user_id = auth.uid());

-- 4. Deeply Nested Tables
-- Practicals (belongs to a session)
DROP POLICY IF EXISTS "Users can manage own practicals" ON "practicals";
CREATE POLICY "Users can manage own practicals" ON "practicals" FOR ALL 
USING (session_id IN (SELECT id FROM sessions WHERE user_id = auth.uid()));

-- Timetable Blocks (belongs to a timetable)
DROP POLICY IF EXISTS "Users can manage own timetable_blocks" ON "timetable_blocks";
CREATE POLICY "Users can manage own timetable_blocks" ON "timetable_blocks" FOR ALL 
USING (timetable_id IN (SELECT id FROM timetable WHERE user_id = auth.uid()));