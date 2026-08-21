ALTER TABLE "timetables" RENAME COLUMN "source_image_url" TO "source_image_path";--> statement-breakpoint
ALTER TABLE "users" DROP CONSTRAINT "users_university_id_fkey";
--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "university_id";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "mode_override";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "attachment_status";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "debt_days";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "capstone_frozen";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "current_week";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "timetable_uploaded";--> statement-breakpoint
DROP TYPE "public"."attachment_status";