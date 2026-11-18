ALTER TABLE "problem_attempts" ADD COLUMN IF NOT EXISTS "source_image_path" text;
ALTER TABLE "submissions" ADD COLUMN IF NOT EXISTS "source_image_path" text;

