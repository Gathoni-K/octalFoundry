CREATE TYPE "public"."debt_log_status" AS ENUM('accumulating', 'penalty_triggered', 'resolved');--> statement-breakpoint
CREATE TYPE "public"."confidence" AS ENUM('low', 'medium', 'high');--> statement-breakpoint
CREATE TYPE "public"."attempt_status" AS ENUM('in_progress', 'resolved', 'abandoned');--> statement-breakpoint
CREATE TYPE "public"."language" AS ENUM('javascript', 'typescript', 'python', 'java', 'php', 'c', 'cpp', 'csharp');--> statement-breakpoint
CREATE TYPE "public"."route" AS ENUM('syntax_error', 'runtime_error', 'correct', 'needs_diagnosis', 'unparseable');--> statement-breakpoint
CREATE TYPE "public"."ocr_timetable_status" AS ENUM('processing', 'active', 'failed');--> statement-breakpoint
CREATE TYPE "public"."extraction_confidence" AS ENUM('low', 'medium', 'high');--> statement-breakpoint
CREATE TYPE "public"."day_of_week" AS ENUM('monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday');--> statement-breakpoint
CREATE TYPE "public"."module_type" AS ENUM('lecture', 'lab', 'seminar', 'other');--> statement-breakpoint
CREATE TABLE "session_metrics" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"hints_given_count" integer DEFAULT 0 NOT NULL,
	"code_iterations_count" integer DEFAULT 0 NOT NULL,
	"resolved_independently" boolean DEFAULT false NOT NULL,
	"time_to_resolution_seconds" integer,
	"coachability_index" numeric(5, 2),
	"socratic_interactions" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "diagnoses" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"problem_attempt_id" uuid NOT NULL,
	"submission_id" uuid NOT NULL,
	"misconception" text NOT NULL,
	"confidence" "confidence" NOT NULL,
	"evidence" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "diagnoses" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "problem_attempts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"milestone_id" uuid,
	"problem_statement" text NOT NULL,
	"expected_answer" text NOT NULL,
	"status" "attempt_status" DEFAULT 'in_progress' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "problem_attempts" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "submissions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"problem_attempt_id" uuid NOT NULL,
	"attempt_number" integer NOT NULL,
	"content" text NOT NULL,
	"submission_type" "submission_type" NOT NULL,
	"language" "language",
	"route" "route" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "submissions" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "timetables" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"status" "ocr_timetable_status" DEFAULT 'processing' NOT NULL,
	"source_image_url" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "timetables" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "timetable_entries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"timetable_id" uuid NOT NULL,
	"day_of_week" "day_of_week" NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"unit_name" text NOT NULL,
	"location" text,
	"instructor" text,
	"module_type" "module_type" NOT NULL,
	"confidence" "extraction_confidence" NOT NULL,
	"confirmed" boolean DEFAULT false NOT NULL,
	"roadmap_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "timetable_entries" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "proof_of_work" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "timetable" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "timetable_blocks" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "proof_of_work" CASCADE;--> statement-breakpoint
DROP TABLE "timetable" CASCADE;--> statement-breakpoint
DROP TABLE "timetable_blocks" CASCADE;--> statement-breakpoint
ALTER TABLE "debt_log" DROP CONSTRAINT "debt_log_sessions_id_fkey";
--> statement-breakpoint
ALTER TABLE "capstones" ALTER COLUMN "status" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "capstones" ALTER COLUMN "status" SET DEFAULT 'active'::text;--> statement-breakpoint
DROP TYPE "public"."capstone_status";--> statement-breakpoint
CREATE TYPE "public"."capstone_status" AS ENUM('active', 'frozen', 'unfrozen', 'completed');--> statement-breakpoint
ALTER TABLE "capstones" ALTER COLUMN "status" SET DEFAULT 'active'::"public"."capstone_status";--> statement-breakpoint
ALTER TABLE "capstones" ALTER COLUMN "status" SET DATA TYPE "public"."capstone_status" USING "status"::"public"."capstone_status";--> statement-breakpoint
ALTER TABLE "submissions" ALTER COLUMN "submission_type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."submission_type";--> statement-breakpoint
CREATE TYPE "public"."submission_type" AS ENUM('code', 'math');--> statement-breakpoint
ALTER TABLE "submissions" ALTER COLUMN "submission_type" SET DATA TYPE "public"."submission_type" USING "submission_type"::"public"."submission_type";--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "display_name" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "capstones" ADD COLUMN "frozen_at" timestamp;--> statement-breakpoint
ALTER TABLE "capstones" ADD COLUMN "unfrozen_at" timestamp;--> statement-breakpoint
ALTER TABLE "capstones" ADD COLUMN "freeze_reason" text;--> statement-breakpoint
ALTER TABLE "capstones" ADD COLUMN "debt_log_id" uuid;--> statement-breakpoint
ALTER TABLE "capstones" ADD COLUMN "makeup_session_id" uuid;--> statement-breakpoint
ALTER TABLE "debt_log" ADD COLUMN "consecutive_skip_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "debt_log" ADD COLUMN "holiday_mode_active" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "debt_log" ADD COLUMN "triggered_penalty_at" timestamp;--> statement-breakpoint
ALTER TABLE "debt_log" ADD COLUMN "penalty_resolved_at" timestamp;--> statement-breakpoint
ALTER TABLE "debt_log" ADD COLUMN "session_ids" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "debt_log" ADD COLUMN "status" "debt_log_status" DEFAULT 'accumulating' NOT NULL;--> statement-breakpoint
ALTER TABLE "debt_log" ADD COLUMN "updated_at" timestamp DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "session_metrics" ADD CONSTRAINT "session_metrics_session_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diagnoses" ADD CONSTRAINT "diagnoses_problem_attempt_id_problem_attempts_id_fk" FOREIGN KEY ("problem_attempt_id") REFERENCES "public"."problem_attempts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "diagnoses" ADD CONSTRAINT "diagnoses_submission_id_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "problem_attempts" ADD CONSTRAINT "problem_attempts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "problem_attempts" ADD CONSTRAINT "problem_attempts_milestone_id_milestones_id_fk" FOREIGN KEY ("milestone_id") REFERENCES "public"."milestones"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "submissions" ADD CONSTRAINT "submissions_problem_attempt_id_problem_attempts_id_fk" FOREIGN KEY ("problem_attempt_id") REFERENCES "public"."problem_attempts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timetables" ADD CONSTRAINT "timetables_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timetable_entries" ADD CONSTRAINT "timetable_entries_timetable_id_timetables_id_fk" FOREIGN KEY ("timetable_id") REFERENCES "public"."timetables"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "capstones" ADD CONSTRAINT "capstones_debt_log_id_fkey" FOREIGN KEY ("debt_log_id") REFERENCES "public"."debt_log"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "capstones" ADD CONSTRAINT "capstones_makeup_session_id_fkey" FOREIGN KEY ("makeup_session_id") REFERENCES "public"."sessions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "capstones" DROP COLUMN "github_repo_url";--> statement-breakpoint
ALTER TABLE "capstones" DROP COLUMN "scan_result";--> statement-breakpoint
ALTER TABLE "capstones" DROP COLUMN "submitted_at";--> statement-breakpoint
ALTER TABLE "debt_log" DROP COLUMN "session_id";--> statement-breakpoint
ALTER TABLE "debt_log" DROP COLUMN "change";--> statement-breakpoint
ALTER TABLE "debt_log" DROP COLUMN "reason";--> statement-breakpoint
DROP POLICY "anyone can view public profile fields" ON "users" CASCADE;--> statement-breakpoint
DROP POLICY "users can insert their own profile" ON "users" CASCADE;--> statement-breakpoint
CREATE POLICY "users can view their own full profile" ON "users" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("users"."id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can view their own diagnoses" ON "diagnoses" AS PERMISSIVE FOR SELECT TO "authenticated" USING (EXISTS (SELECT 1 FROM problem_attempts WHERE problem_attempts.id = "diagnoses"."problem_attempt_id" AND problem_attempts.user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "users can view their own problem attempts" ON "problem_attempts" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("problem_attempts"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can insert their own problem attempts" ON "problem_attempts" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("problem_attempts"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can update their own problem attempts" ON "problem_attempts" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("problem_attempts"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can view their own submissions" ON "submissions" AS PERMISSIVE FOR SELECT TO "authenticated" USING (EXISTS (SELECT 1 FROM problem_attempts WHERE problem_attempts.id = "submissions"."problem_attempt_id" AND problem_attempts.user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "users can insert their own submissions" ON "submissions" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (EXISTS (SELECT 1 FROM problem_attempts WHERE problem_attempts.id = "submissions"."problem_attempt_id" AND problem_attempts.user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "users can view their own timetables" ON "timetables" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("timetables"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can insert their own timetables" ON "timetables" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("timetables"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can view their own timetable entries" ON "timetable_entries" AS PERMISSIVE FOR SELECT TO "authenticated" USING (EXISTS (SELECT 1 FROM timetables WHERE timetables.id = "timetable_entries"."timetable_id" AND timetables.user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "users can insert their own timetable entries" ON "timetable_entries" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (EXISTS (SELECT 1 FROM timetables WHERE timetables.id = "timetable_entries"."timetable_id" AND timetables.user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "users can update their own timetable entries" ON "timetable_entries" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (EXISTS (SELECT 1 FROM timetables WHERE timetables.id = "timetable_entries"."timetable_id" AND timetables.user_id = auth.uid()));--> statement-breakpoint
DROP TYPE "public"."debt_reason";--> statement-breakpoint
DROP TYPE "public"."ocr_status";--> statement-breakpoint
DROP TYPE "public"."block_type";