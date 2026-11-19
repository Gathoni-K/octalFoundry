DO $$ BEGIN
    CREATE TYPE "public"."roadmap_type" AS ENUM('academic', 'industry');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

ALTER TABLE "roadmap" ADD COLUMN IF NOT EXISTS "type" "public"."roadmap_type" DEFAULT 'academic' NOT NULL;

ALTER TABLE "timetables" ADD COLUMN IF NOT EXISTS "academic_term" text;

ALTER TABLE "units" ADD COLUMN IF NOT EXISTS "academic_term" text;
ALTER TABLE "units" ADD COLUMN IF NOT EXISTS "timetable_id" uuid REFERENCES "public"."timetables"("id") ON DELETE SET NULL;

ALTER TABLE "milestones" ADD COLUMN IF NOT EXISTS "category" text;
ALTER TABLE "milestones" ADD COLUMN IF NOT EXISTS "tools" jsonb DEFAULT '[]'::jsonb;
ALTER TABLE "milestones" ADD COLUMN IF NOT EXISTS "project_idea" text;

