CREATE TYPE "public"."capstone_status" AS ENUM('in_progress', 'submitted', 'frozen', 'completed');--> statement-breakpoint
CREATE TYPE "public"."debt_reason" AS ENUM('postponed', 'recovered', 'compressed');--> statement-breakpoint
CREATE TYPE "public"."submission_type" AS ENUM('code_snippet', 'concept_summary', 'github_commit');--> statement-breakpoint
CREATE TYPE "public"."session_calendar_mode" AS ENUM('school', 'holiday');--> statement-breakpoint
CREATE TYPE "public"."session_status" AS ENUM('scheduled', 'postponed', 'recovered', 'completed');--> statement-breakpoint
CREATE TYPE "public"."ocr_status" AS ENUM('pending', 'processed', 'failed');--> statement-breakpoint
CREATE TYPE "public"."block_type" AS ENUM('class', 'free');--> statement-breakpoint
CREATE TYPE "public"."univeristy" AS ENUM('private', 'public');--> statement-breakpoint
CREATE TYPE "public"."attachment_status" AS ENUM('none', 'active', 'completed');--> statement-breakpoint
CREATE TYPE "public"."calendar" AS ENUM('holiday', 'school');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('student', 'admin', 'publicViewer');--> statement-breakpoint
CREATE TYPE "public"."week_status" AS ENUM('locked', 'active', 'completed');--> statement-breakpoint
CREATE TABLE "badges" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"track_id" uuid NOT NULL,
	"skills_mastered" text[] NOT NULL,
	"github_repo_url" text NOT NULL,
	"github_scan_passed" boolean DEFAULT false NOT NULL,
	"github_scan_metadata" json,
	"verification_hash" text NOT NULL,
	"issued_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "capstones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"track_id" uuid NOT NULL,
	"status" "capstone_status" DEFAULT 'in_progress' NOT NULL,
	"github_repo_url" text,
	"scan_result" json,
	"submitted_at" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "debt_log" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"change" real NOT NULL,
	"reason" "debt_reason" NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "practicals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"instructions" text,
	"submission_content" text,
	"passed" boolean DEFAULT false NOT NULL,
	"ai_feedback" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "proof_of_work" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"submission_type" "submission_type" DEFAULT 'concept_summary' NOT NULL,
	"content" text,
	"ai_feedback" text,
	"score" integer,
	"passed" boolean DEFAULT false NOT NULL,
	"submitted_at" timestamp DEFAULT now() NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"week_id" uuid NOT NULL,
	"calendar_mode" "session_calendar_mode" NOT NULL,
	"session_status" "session_status" DEFAULT 'scheduled' NOT NULL,
	"is_compressed" boolean DEFAULT false NOT NULL,
	"scheduled_time" time NOT NULL,
	"intro_video_url" text,
	"duration_minutes" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "timetable" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"raw_file_url" text NOT NULL,
	"ocr_status" "ocr_status" DEFAULT 'pending' NOT NULL,
	"confirmed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "timetable_blocks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"timetable_id" uuid NOT NULL,
	"day_of_week" varchar(20) NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"block_type" "block_type" DEFAULT 'class' NOT NULL,
	"unit_name" varchar(100),
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tracks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"description" text,
	"total_weeks" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "university" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"semester_start" timestamp NOT NULL,
	"semester_end" timestamp NOT NULL,
	"holiday_start" timestamp NOT NULL,
	"holiday_end" timestamp NOT NULL,
	"university" "univeristy" DEFAULT 'public' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar(100) NOT NULL,
	"email" varchar(100) NOT NULL,
	"password_hash" text,
	"university_id" uuid NOT NULL,
	"role" "role" DEFAULT 'student' NOT NULL,
	"calendar" "calendar" DEFAULT 'school' NOT NULL,
	"mode_override" "calendar",
	"attachment_status" "attachment_status" DEFAULT 'none' NOT NULL,
	"debt_days" real DEFAULT 0 NOT NULL,
	"capstone_frozen" boolean DEFAULT false NOT NULL,
	"current_week" integer DEFAULT 1 NOT NULL,
	"timetable_uploaded" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "users_email_unique" UNIQUE("email")
);
--> statement-breakpoint
CREATE TABLE "weeks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"track_id" uuid NOT NULL,
	"week_number" integer NOT NULL,
	"title" varchar(100) NOT NULL,
	"week_status" "week_status" DEFAULT 'locked' NOT NULL,
	"is_committed" boolean DEFAULT false,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "badges" ADD CONSTRAINT "badges_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "badges" ADD CONSTRAINT "badges_tracks_id_fkey" FOREIGN KEY ("track_id") REFERENCES "public"."tracks"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "capstones" ADD CONSTRAINT "capstones_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "capstones" ADD CONSTRAINT "capstones_tracks_id_fkey" FOREIGN KEY ("track_id") REFERENCES "public"."tracks"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "debt_log" ADD CONSTRAINT "debt_log_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "debt_log" ADD CONSTRAINT "debt_log_sessions_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "practicals" ADD CONSTRAINT "sessions_practicals_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proof_of_work" ADD CONSTRAINT "proof_of_work_sessions_id_fkey" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "proof_of_work" ADD CONSTRAINT "proof_of_work_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_users_id_fkey" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_week_id_fkey" FOREIGN KEY ("week_id") REFERENCES "public"."weeks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timetable" ADD CONSTRAINT "timetable_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timetable_blocks" ADD CONSTRAINT "timetable_blocks_timetable_id_fkey" FOREIGN KEY ("timetable_id") REFERENCES "public"."timetable"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_university_id_fkey" FOREIGN KEY ("university_id") REFERENCES "public"."university"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "weeks" ADD CONSTRAINT "weeks_tracks_id_fkey" FOREIGN KEY ("track_id") REFERENCES "public"."tracks"("id") ON DELETE cascade ON UPDATE no action;