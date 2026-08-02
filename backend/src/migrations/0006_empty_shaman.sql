CREATE TABLE "math_submission_steps" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"submission_id" uuid NOT NULL,
	"step_number" integer NOT NULL,
	"content" text NOT NULL,
	"confidence" "extraction_confidence",
	"confirmed" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "math_submission_steps" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "review_comments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"submission_id" uuid NOT NULL,
	"line_number" integer,
	"step_number" integer,
	"comment" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "review_comments" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "submissions" ALTER COLUMN "content" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "math_submission_steps" ADD CONSTRAINT "math_submission_steps_submission_id_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "review_comments" ADD CONSTRAINT "review_comments_submission_id_submissions_id_fk" FOREIGN KEY ("submission_id") REFERENCES "public"."submissions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE POLICY "users can view their own math submission steps" ON "math_submission_steps" AS PERMISSIVE FOR SELECT TO "authenticated" USING (EXISTS (
            SELECT 1 FROM submissions
            JOIN problem_attempts ON problem_attempts.id = submissions.problem_attempt_id
            WHERE submissions.id = "math_submission_steps"."submission_id" AND problem_attempts.user_id = auth.uid()
        ));--> statement-breakpoint
CREATE POLICY "users can view their own review comments" ON "review_comments" AS PERMISSIVE FOR SELECT TO "authenticated" USING (EXISTS (
            SELECT 1 FROM submissions
            JOIN problem_attempts ON problem_attempts.id = submissions.problem_attempt_id
            WHERE submissions.id = "review_comments"."submission_id" AND problem_attempts.user_id = auth.uid()
        ));