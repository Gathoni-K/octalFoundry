CREATE TYPE "public"."term_type" AS ENUM('school', 'holiday');--> statement-breakpoint
CREATE TABLE "academic_terms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"term_type" "term_type" NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL
);
