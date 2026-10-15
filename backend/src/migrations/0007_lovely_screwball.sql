CREATE TYPE "public"."match_status" AS ENUM('unmatched', 'auto_matched', 'student_confirmed', 'new_roadmap_created');--> statement-breakpoint
CREATE TYPE "public"."probe_assessment" AS ENUM('solid', 'partial', 'weak');--> statement-breakpoint
CREATE TYPE "public"."resource_status" AS ENUM('processing', 'ready', 'failed');--> statement-breakpoint
ALTER TYPE "public"."route" ADD VALUE 'processing';--> statement-breakpoint
CREATE TABLE "concept_probes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"milestone_id" uuid NOT NULL,
	"question" text NOT NULL,
	"response" text,
	"assessment" "probe_assessment",
	"remark" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"answered_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "concept_probes" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "resource_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"source_file_path" text NOT NULL,
	"status" "resource_status" DEFAULT 'processing' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "resource_documents" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "resource_chunks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"document_id" uuid NOT NULL,
	"chunk_index" integer NOT NULL,
	"content" text NOT NULL,
	"embedding" vector(768) NOT NULL
);
--> statement-breakpoint
ALTER TABLE "resource_chunks" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "tracks" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "modules" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "weeks" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "user_progress" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "badges" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "capstones" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "debt_log" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "practicals" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "sessions" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "session_metrics" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "university" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "tracks" CASCADE;--> statement-breakpoint
DROP TABLE "modules" CASCADE;--> statement-breakpoint
DROP TABLE "weeks" CASCADE;--> statement-breakpoint
DROP TABLE "user_progress" CASCADE;--> statement-breakpoint
DROP TABLE "badges" CASCADE;--> statement-breakpoint
DROP TABLE "capstones" CASCADE;--> statement-breakpoint
DROP TABLE "debt_log" CASCADE;--> statement-breakpoint
DROP TABLE "practicals" CASCADE;--> statement-breakpoint
DROP TABLE "sessions" CASCADE;--> statement-breakpoint
DROP TABLE "session_metrics" CASCADE;--> statement-breakpoint
DROP TABLE "university" CASCADE;--> statement-breakpoint
ALTER TABLE "timetable_entries" ADD COLUMN "match_status" "match_status" DEFAULT 'unmatched' NOT NULL;--> statement-breakpoint
ALTER TABLE "concept_probes" ADD CONSTRAINT "concept_probes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "concept_probes" ADD CONSTRAINT "concept_probes_milestone_id_milestones_id_fk" FOREIGN KEY ("milestone_id") REFERENCES "public"."milestones"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resource_documents" ADD CONSTRAINT "resource_documents_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "resource_chunks" ADD CONSTRAINT "resource_chunks_document_id_resource_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."resource_documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "timetable_entries" ADD CONSTRAINT "timetable_entries_roadmap_id_roadmap_id_fk" FOREIGN KEY ("roadmap_id") REFERENCES "public"."roadmap"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "users can view their own probes" ON "concept_probes" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("concept_probes"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can insert their own documents" ON "resource_documents" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("resource_documents"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can view their own documents" ON "resource_documents" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("resource_documents"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can view chunks of their own documents" ON "resource_chunks" AS PERMISSIVE FOR SELECT TO "authenticated" USING (EXISTS (SELECT 1 FROM resource_documents WHERE resource_documents.id = "resource_chunks"."document_id" AND resource_documents.user_id = auth.uid()));--> statement-breakpoint
DROP TYPE "public"."week_status";--> statement-breakpoint
DROP TYPE "public"."progress_status";--> statement-breakpoint
DROP TYPE "public"."capstone_status";--> statement-breakpoint
DROP TYPE "public"."debt_log_status";--> statement-breakpoint
DROP TYPE "public"."session_calendar_mode";--> statement-breakpoint
DROP TYPE "public"."session_status";--> statement-breakpoint
DROP TYPE "public"."univeristy";