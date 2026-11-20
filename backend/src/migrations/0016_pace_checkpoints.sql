DO $$ BEGIN
    CREATE TYPE "public"."checkpoint_source" AS ENUM('algorithm', 'student');
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "pace_checkpoints" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "roadmap_id" uuid NOT NULL REFERENCES "public"."roadmap"("id") ON DELETE CASCADE,
    "checkpoint_milestone_id" uuid NOT NULL REFERENCES "public"."milestones"("id") ON DELETE RESTRICT,
    "source" "public"."checkpoint_source" NOT NULL,
    "created_at" timestamptz DEFAULT now()
);

ALTER TABLE "pace_checkpoints" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users can view their own pace checkpoints"
    ON "pace_checkpoints"
    FOR SELECT
    TO "authenticated"
    USING (EXISTS (SELECT 1 FROM "roadmap" WHERE "roadmap"."id" = "pace_checkpoints"."roadmap_id" AND "roadmap"."user_id" = auth.uid()));

CREATE POLICY "users can insert their own pace checkpoints"
    ON "pace_checkpoints"
    FOR INSERT
    TO "authenticated"
    WITH CHECK ("source" = 'student' AND EXISTS (SELECT 1 FROM "roadmap" WHERE "roadmap"."id" = "pace_checkpoints"."roadmap_id" AND "roadmap"."user_id" = auth.uid()));

