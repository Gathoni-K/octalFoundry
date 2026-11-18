DO $$ BEGIN
    CREATE TYPE "public"."misconception_status" AS ENUM('active', 'resolved');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "student_misconceptions" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "user_id" uuid NOT NULL REFERENCES "users"("id") ON DELETE CASCADE,
    "milestone_id" uuid NOT NULL REFERENCES "milestones"("id") ON DELETE CASCADE,
    "misconception" text NOT NULL,
    "frequency" integer DEFAULT 1 NOT NULL,
    "last_observed_at" timestamp with time zone DEFAULT now() NOT NULL,
    "status" "public"."misconception_status" DEFAULT 'active' NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL,
    "updated_at" timestamp with time zone DEFAULT now() NOT NULL,
    CONSTRAINT "student_misconceptions_user_milestone_misconception_unique" UNIQUE ("user_id", "milestone_id", "misconception")
);

ALTER TABLE "student_misconceptions" ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "users can view their own misconceptions" ON "student_misconceptions";
CREATE POLICY "users can view their own misconceptions" ON "student_misconceptions"
    FOR SELECT TO authenticated USING ("user_id" = auth.uid());

DROP POLICY IF EXISTS "users can insert their own misconceptions" ON "student_misconceptions";
CREATE POLICY "users can insert their own misconceptions" ON "student_misconceptions"
    FOR INSERT TO authenticated WITH CHECK ("user_id" = auth.uid());

DROP POLICY IF EXISTS "users can update their own misconceptions" ON "student_misconceptions";
CREATE POLICY "users can update their own misconceptions" ON "student_misconceptions"
    FOR UPDATE TO authenticated USING ("user_id" = auth.uid());

DROP POLICY IF EXISTS "users can delete their own misconceptions" ON "student_misconceptions";
CREATE POLICY "users can delete their own misconceptions" ON "student_misconceptions"
    FOR DELETE TO authenticated USING ("user_id" = auth.uid());

