DO $$ BEGIN
    CREATE TYPE "public"."ai_feature" AS ENUM (
        'ocr_timetable',
        'ocr_math',
        'diagnosis',
        'embedding',
        'probe_generation',
        'roadmap_generation',
        'industry_mapping',
        'chat',
        'hint_generation',
        'tone_guardrail',
        'probe_evaluation'
    );
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "ai_usage_logs" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "user_id" uuid REFERENCES "public"."users"("id") ON DELETE cascade,
    "feature" "public"."ai_feature" NOT NULL,
    "model" text NOT NULL,
    "prompt_tokens" integer DEFAULT 0 NOT NULL,
    "completion_tokens" integer DEFAULT 0 NOT NULL,
    "total_tokens" integer DEFAULT 0 NOT NULL,
    "created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS "idx_ai_usage_logs_user_created" ON "ai_usage_logs" ("user_id", "created_at");
CREATE INDEX IF NOT EXISTS "idx_ai_usage_logs_feature" ON "ai_usage_logs" ("feature");

ALTER TABLE "ai_usage_logs" ENABLE ROW LEVEL SECURITY;

DO $$ BEGIN
    CREATE POLICY "users can view their own ai usage logs"
        ON "ai_usage_logs"
        FOR SELECT
        TO authenticated
        USING ("user_id" = auth.uid());
EXCEPTION
    WHEN duplicate_object THEN null;
END $$;

