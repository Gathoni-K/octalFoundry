CREATE TYPE "public"."roadmap_type" AS ENUM('academic', 'industry');--> statement-breakpoint
CREATE TYPE "public"."checkpoint_source" AS ENUM('algorithm', 'student');--> statement-breakpoint
CREATE TYPE "public"."misconception_status" AS ENUM('active', 'resolved');--> statement-breakpoint
CREATE TYPE "public"."session_category" AS ENUM('lecture', 'tutorial', 'lab', 'seminar', 'other');--> statement-breakpoint
CREATE TYPE "public"."session_review_status" AS ENUM('needs_review', 'confirmed', 'edited');--> statement-breakpoint
CREATE TYPE "public"."session_source" AS ENUM('ai', 'manual');--> statement-breakpoint
CREATE TYPE "public"."session_override_type" AS ENUM('moved', 'venue_changed', 'cancelled', 'extra');--> statement-breakpoint
CREATE TYPE "public"."ai_feature" AS ENUM('ocr_timetable', 'ocr_math', 'diagnosis', 'embedding', 'probe_generation', 'roadmap_generation', 'industry_mapping', 'chat', 'hint_generation', 'tone_guardrail', 'probe_evaluation');--> statement-breakpoint
ALTER TYPE "public"."module_type" ADD VALUE 'tutorial' BEFORE 'lab';--> statement-breakpoint
CREATE TABLE "pace_checkpoints" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"roadmap_id" uuid NOT NULL,
	"checkpoint_milestone_id" uuid NOT NULL,
	"source" "checkpoint_source" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "pace_checkpoints" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "student_misconceptions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"milestone_id" uuid NOT NULL,
	"misconception" text NOT NULL,
	"frequency" integer DEFAULT 1 NOT NULL,
	"last_observed_at" timestamp with time zone DEFAULT now() NOT NULL,
	"status" "misconception_status" DEFAULT 'active' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "student_misconceptions_user_milestone_misconception_unique" UNIQUE("user_id","milestone_id","misconception")
);
--> statement-breakpoint
ALTER TABLE "student_misconceptions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "units" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"timetable_id" uuid,
	"code" text,
	"name" text NOT NULL,
	"color" text,
	"academic_term" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "units_user_name_unique" UNIQUE("user_id","name")
);
--> statement-breakpoint
ALTER TABLE "units" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "timetable_sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"unit_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"timetable_id" uuid,
	"legacy_entry_id" uuid,
	"roadmap_id" uuid,
	"day_of_week" "day_of_week" NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"venue" text,
	"instructor" text,
	"category" "session_category" DEFAULT 'other' NOT NULL,
	"field_confidence" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"review_status" "session_review_status" DEFAULT 'needs_review' NOT NULL,
	"source" "session_source" DEFAULT 'ai' NOT NULL,
	"original_values" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"user_edited" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "timetable_sessions_legacy_entry_id_unique" UNIQUE("legacy_entry_id"),
	CONSTRAINT "timetable_sessions_time_check" CHECK ("timetable_sessions"."end_time" > "timetable_sessions"."start_time")
);
--> statement-breakpoint
ALTER TABLE "timetable_sessions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "session_overrides" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid,
	"unit_id" uuid,
	"user_id" uuid NOT NULL,
	"applies_on" date NOT NULL,
	"type" "session_override_type" NOT NULL,
	"new_date" date,
	"new_start_time" time,
	"new_end_time" time,
	"new_venue" text,
	"note" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "session_overrides_session_date_unique" UNIQUE("session_id","applies_on"),
	CONSTRAINT "session_overrides_extra_check" CHECK (("session_overrides"."type" = 'extra' AND "session_overrides"."unit_id" IS NOT NULL) OR ("session_overrides"."type" != 'extra' AND "session_overrides"."session_id" IS NOT NULL)),
	CONSTRAINT "session_overrides_time_check" CHECK ("session_overrides"."new_start_time" IS NULL OR "session_overrides"."new_end_time" IS NULL OR "session_overrides"."new_end_time" > "session_overrides"."new_start_time")
);
--> statement-breakpoint
ALTER TABLE "session_overrides" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "correction_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"field" text NOT NULL,
	"original_value" text,
	"corrected_value" text,
	"ai_confidence" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "correction_logs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "session_history" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"changed_fields" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "session_history" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "industry_recommendation_cache" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"unit_signature" text NOT NULL,
	"recommendations" jsonb NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "industry_recommendation_cache" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "ai_usage_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"feature" "ai_feature" NOT NULL,
	"model" text NOT NULL,
	"prompt_tokens" integer DEFAULT 0 NOT NULL,
	"completion_tokens" integer DEFAULT 0 NOT NULL,
	"total_tokens" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "ai_usage_logs" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "user_activity_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"action" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "has_onboarded" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "milestones" ADD COLUMN "category" text;--> statement-breakpoint
ALTER TABLE "milestones" ADD COLUMN "tools" jsonb DEFAULT '[]'::jsonb;--> statement-breakpoint
ALTER TABLE "milestones" ADD COLUMN "project_idea" text;--> statement-breakpoint
ALTER TABLE "roadmap" ADD COLUMN "type" "roadmap_type" DEFAULT 'academic' NOT NULL;--> statement-breakpoint
ALTER TABLE "problem_attempts" ADD COLUMN "source_image_path" text;--> statement-breakpoint
ALTER TABLE "submissions" ADD COLUMN "source_image_path" text;--> statement-breakpoint
ALTER TABLE "timetables" ADD COLUMN "academic_term" text;--> statement-breakpoint
ALTER TABLE "concept_probes" ADD COLUMN "misconception" text;--> statement-breakpoint
ALTER TABLE "resource_documents" ADD COLUMN "error_code" text;--> statement-breakpoint
ALTER TABLE "resource_documents" ADD COLUMN "error_message" text;--> statement-breakpoint
ALTER TABLE "pace_checkpoints" ADD CONSTRAINT "pace_checkpoints_roadmap_id_roadmap_id_fk" FOREIGN KEY ("roadmap_id") REFERENCES "public"."roadmap"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pace_checkpoints" ADD CONSTRAINT "pace_checkpoints_checkpoint_milestone_id_milestones_id_fk" FOREIGN KEY ("checkpoint_milestone_id") REFERENCES "public"."milestones"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_misconceptions" ADD CONSTRAINT "student_misconceptions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "student_misconceptions" ADD CONSTRAINT "student_misconceptions_milestone_id_milestones_id_fk" FOREIGN KEY ("milestone_id") REFERENCES "public"."milestones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "units" ADD CONSTRAINT "units_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "units" ADD CONSTRAINT "units_timetable_id_timetables_id_fk" FOREIGN KEY ("timetable_id") REFERENCES "public"."timetables"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timetable_sessions" ADD CONSTRAINT "timetable_sessions_unit_id_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timetable_sessions" ADD CONSTRAINT "timetable_sessions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timetable_sessions" ADD CONSTRAINT "timetable_sessions_timetable_id_timetables_id_fk" FOREIGN KEY ("timetable_id") REFERENCES "public"."timetables"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timetable_sessions" ADD CONSTRAINT "timetable_sessions_legacy_entry_id_timetable_entries_id_fk" FOREIGN KEY ("legacy_entry_id") REFERENCES "public"."timetable_entries"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timetable_sessions" ADD CONSTRAINT "timetable_sessions_roadmap_id_roadmap_id_fk" FOREIGN KEY ("roadmap_id") REFERENCES "public"."roadmap"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_overrides" ADD CONSTRAINT "session_overrides_session_id_timetable_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."timetable_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_overrides" ADD CONSTRAINT "session_overrides_unit_id_units_id_fk" FOREIGN KEY ("unit_id") REFERENCES "public"."units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_overrides" ADD CONSTRAINT "session_overrides_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "correction_logs" ADD CONSTRAINT "correction_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "correction_logs" ADD CONSTRAINT "correction_logs_session_id_timetable_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."timetable_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_history" ADD CONSTRAINT "session_history_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_history" ADD CONSTRAINT "session_history_session_id_timetable_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."timetable_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "industry_recommendation_cache" ADD CONSTRAINT "industry_recommendation_cache_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_usage_logs" ADD CONSTRAINT "ai_usage_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_activity_logs" ADD CONSTRAINT "user_activity_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "industry_recommendation_cache_user_signature_unique" ON "industry_recommendation_cache" USING btree ("user_id","unit_signature");--> statement-breakpoint
CREATE INDEX "idx_ai_usage_logs_user_created" ON "ai_usage_logs" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_ai_usage_logs_feature" ON "ai_usage_logs" USING btree ("feature");--> statement-breakpoint
CREATE INDEX "idx_user_activity_logs_user_created" ON "user_activity_logs" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_user_activity_logs_created" ON "user_activity_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_milestones_roadmap_id" ON "milestones" USING btree ("roadmap_id");--> statement-breakpoint
CREATE INDEX "idx_roadmap_user_id" ON "roadmap" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_roadmap_user_status_type" ON "roadmap" USING btree ("user_id","status","type");--> statement-breakpoint
CREATE INDEX "idx_concept_probes_user_id" ON "concept_probes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_concept_probes_milestone_id" ON "concept_probes" USING btree ("milestone_id");--> statement-breakpoint
CREATE INDEX "idx_concept_probes_user_created" ON "concept_probes" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE POLICY "users can view their own pace checkpoints" ON "pace_checkpoints" AS PERMISSIVE FOR SELECT TO "authenticated" USING (EXISTS (SELECT 1 FROM roadmap WHERE roadmap.id = "pace_checkpoints"."roadmap_id" AND roadmap.user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "users can insert their own pace checkpoints" ON "pace_checkpoints" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (source = 'student' AND EXISTS (SELECT 1 FROM roadmap WHERE roadmap.id = "pace_checkpoints"."roadmap_id" AND roadmap.user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "users can view their own misconceptions" ON "student_misconceptions" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("student_misconceptions"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can insert their own misconceptions" ON "student_misconceptions" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("student_misconceptions"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can update their own misconceptions" ON "student_misconceptions" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("student_misconceptions"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can delete their own misconceptions" ON "student_misconceptions" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("student_misconceptions"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can view own units" ON "units" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("units"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can insert own units" ON "units" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("units"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can update own units" ON "units" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("units"."user_id" = auth.uid()) WITH CHECK ("units"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can delete own units" ON "units" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("units"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can view own timetable_sessions" ON "timetable_sessions" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("timetable_sessions"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can insert own timetable_sessions" ON "timetable_sessions" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("timetable_sessions"."user_id" = auth.uid() AND EXISTS (SELECT 1 FROM units u WHERE u.id = "timetable_sessions"."unit_id" AND u.user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "users can update own timetable_sessions" ON "timetable_sessions" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("timetable_sessions"."user_id" = auth.uid()) WITH CHECK ("timetable_sessions"."user_id" = auth.uid() AND EXISTS (SELECT 1 FROM units u WHERE u.id = "timetable_sessions"."unit_id" AND u.user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "users can delete own timetable_sessions" ON "timetable_sessions" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("timetable_sessions"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can view own session_overrides" ON "session_overrides" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("session_overrides"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can insert own session_overrides" ON "session_overrides" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("session_overrides"."user_id" = auth.uid() AND ("session_overrides"."session_id" IS NULL OR EXISTS (SELECT 1 FROM timetable_sessions s WHERE s.id = "session_overrides"."session_id" AND s.user_id = auth.uid())) AND ("session_overrides"."unit_id" IS NULL OR EXISTS (SELECT 1 FROM units u WHERE u.id = "session_overrides"."unit_id" AND u.user_id = auth.uid())));--> statement-breakpoint
CREATE POLICY "users can update own session_overrides" ON "session_overrides" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("session_overrides"."user_id" = auth.uid()) WITH CHECK ("session_overrides"."user_id" = auth.uid() AND ("session_overrides"."session_id" IS NULL OR EXISTS (SELECT 1 FROM timetable_sessions s WHERE s.id = "session_overrides"."session_id" AND s.user_id = auth.uid())) AND ("session_overrides"."unit_id" IS NULL OR EXISTS (SELECT 1 FROM units u WHERE u.id = "session_overrides"."unit_id" AND u.user_id = auth.uid())));--> statement-breakpoint
CREATE POLICY "users can delete own session_overrides" ON "session_overrides" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("session_overrides"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can view own correction_logs" ON "correction_logs" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("correction_logs"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can view own session_history" ON "session_history" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("session_history"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can view their own recommendation cache" ON "industry_recommendation_cache" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("industry_recommendation_cache"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can insert their own recommendation cache" ON "industry_recommendation_cache" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("industry_recommendation_cache"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can update their own recommendation cache" ON "industry_recommendation_cache" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("industry_recommendation_cache"."user_id" = auth.uid()) WITH CHECK ("industry_recommendation_cache"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can delete their own recommendation cache" ON "industry_recommendation_cache" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("industry_recommendation_cache"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can view their own ai usage logs" ON "ai_usage_logs" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("ai_usage_logs"."user_id" = auth.uid());