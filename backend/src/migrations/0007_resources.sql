CREATE EXTENSION IF NOT EXISTS vector;

DO $$ BEGIN
 CREATE TYPE "public"."resource_status" AS ENUM('processing', 'ready', 'failed');
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

CREATE TABLE IF NOT EXISTS "resource_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"title" text NOT NULL,
	"source_file_path" text NOT NULL,
	"status" "resource_status" DEFAULT 'processing' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "resource_chunks" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"document_id" uuid NOT NULL,
	"chunk_index" integer NOT NULL,
	"content" text NOT NULL,
	"embedding" vector(768) NOT NULL
);

DO $$ BEGIN
 ALTER TABLE "resource_documents" ADD CONSTRAINT "resource_documents_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

DO $$ BEGIN
 ALTER TABLE "resource_chunks" ADD CONSTRAINT "resource_chunks_document_id_resource_documents_id_fk" FOREIGN KEY ("document_id") REFERENCES "public"."resource_documents"("id") ON DELETE cascade ON UPDATE no action;
EXCEPTION
 WHEN duplicate_object THEN null;
END $$;

ALTER TABLE "resource_documents" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "resource_chunks" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users can insert their own documents" ON "resource_documents" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("resource_documents"."user_id" = auth.uid());
CREATE POLICY "users can view their own documents" ON "resource_documents" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("resource_documents"."user_id" = auth.uid());
CREATE POLICY "users can view chunks of their own documents" ON "resource_chunks" AS PERMISSIVE FOR SELECT TO "authenticated" USING (EXISTS (SELECT 1 FROM resource_documents WHERE resource_documents.id = "resource_chunks"."document_id" AND resource_documents.user_id = auth.uid()));
