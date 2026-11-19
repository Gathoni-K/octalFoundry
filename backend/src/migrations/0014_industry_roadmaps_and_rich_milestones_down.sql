ALTER TABLE "milestones" DROP COLUMN IF EXISTS "project_idea";
ALTER TABLE "milestones" DROP COLUMN IF EXISTS "tools";
ALTER TABLE "milestones" DROP COLUMN IF EXISTS "category";

ALTER TABLE "units" DROP COLUMN IF EXISTS "timetable_id";
ALTER TABLE "units" DROP COLUMN IF EXISTS "academic_term";

ALTER TABLE "timetables" DROP COLUMN IF EXISTS "academic_term";

ALTER TABLE "roadmap" DROP COLUMN IF EXISTS "type";
DROP TYPE IF EXISTS "public"."roadmap_type";

