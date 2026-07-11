CREATE TYPE "public"."progress" AS ENUM('notStarted', 'inProgress', 'completed');--> statement-breakpoint
CREATE TYPE "public"."status" AS ENUM('generating', 'active', 'archived', 'failed');--> statement-breakpoint
CREATE TABLE "milestones" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"roadmap_id" uuid NOT NULL,
	"progress" "progress" DEFAULT 'notStarted' NOT NULL,
	"title" varchar(100) NOT NULL,
	"description" text NOT NULL,
	"order" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "milestones" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "roadmap" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"status" "status" DEFAULT 'generating' NOT NULL,
	"topic" varchar(100),
	"step_count" integer,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "roadmap" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE TABLE "milestone_dependencies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"milestone_id" uuid NOT NULL,
	"depends_on_milestone_id" uuid NOT NULL,
	CONSTRAINT "milestone_dependencies_milestone_id_depends_on_milestone_id_unique" UNIQUE("milestone_id","depends_on_milestone_id")
);
--> statement-breakpoint
ALTER TABLE "milestone_dependencies" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "users" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "email" SET DATA TYPE varchar(255);--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "created_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "updated_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "updated_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "display_name" varchar(100);--> statement-breakpoint
ALTER TABLE "milestones" ADD CONSTRAINT "milestones_roadmap_id_roadmap_id_fk" FOREIGN KEY ("roadmap_id") REFERENCES "public"."roadmap"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "roadmap" ADD CONSTRAINT "roadmap_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "milestone_dependencies" ADD CONSTRAINT "milestone_dependencies_milestone_id_milestones_id_fk" FOREIGN KEY ("milestone_id") REFERENCES "public"."milestones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "milestone_dependencies" ADD CONSTRAINT "milestone_dependencies_depends_on_milestone_id_milestones_id_fk" FOREIGN KEY ("depends_on_milestone_id") REFERENCES "public"."milestones"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "name";--> statement-breakpoint
ALTER TABLE "users" DROP COLUMN "password_hash";--> statement-breakpoint
CREATE POLICY "anyone can view public profile fields" ON "users" AS PERMISSIVE FOR SELECT TO public USING (true);--> statement-breakpoint
CREATE POLICY "users can update their own profile" ON "users" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("users"."id" = auth.uid()) WITH CHECK ("users"."id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can delete their own profile" ON "users" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("users"."id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can insert their own profile" ON "users" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("users"."id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can view their own milestones" ON "milestones" AS PERMISSIVE FOR SELECT TO "authenticated" USING (EXISTS (SELECT 1 FROM roadmap WHERE roadmap.id = "milestones"."roadmap_id" AND roadmap.user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "users can insert their own milestones" ON "milestones" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (EXISTS (SELECT 1 FROM roadmap WHERE roadmap.id = "milestones"."roadmap_id" AND roadmap.user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "users can update their own milestones" ON "milestones" AS PERMISSIVE FOR UPDATE TO "authenticated" USING (EXISTS (SELECT 1 FROM roadmap WHERE roadmap.id = "milestones"."roadmap_id" AND roadmap.user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "users can delete their own milestones" ON "milestones" AS PERMISSIVE FOR DELETE TO "authenticated" USING (EXISTS (SELECT 1 FROM roadmap WHERE roadmap.id = "milestones"."roadmap_id" AND roadmap.user_id = auth.uid()));--> statement-breakpoint
CREATE POLICY "users can view their own roadmaps" ON "roadmap" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("roadmap"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can insert their own roadmaps" ON "roadmap" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("roadmap"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can update their own roadmaps" ON "roadmap" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("roadmap"."user_id" = auth.uid()) WITH CHECK ("roadmap"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can delete their own roadmaps" ON "roadmap" AS PERMISSIVE FOR DELETE TO "authenticated" USING ("roadmap"."user_id" = auth.uid());--> statement-breakpoint
CREATE POLICY "users can view their own milestone dependencies" ON "milestone_dependencies" AS PERMISSIVE FOR SELECT TO "authenticated" USING (EXISTS (
            SELECT 1 FROM milestones
            JOIN roadmap ON roadmap.id = milestones.roadmap_id
            WHERE milestones.id = "milestone_dependencies"."milestone_id" AND roadmap.user_id = auth.uid()
        ));--> statement-breakpoint
CREATE POLICY "users can insert their own milestone dependencies" ON "milestone_dependencies" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK (EXISTS (
            SELECT 1 FROM milestones
            JOIN roadmap ON roadmap.id = milestones.roadmap_id
            WHERE milestones.id = "milestone_dependencies"."milestone_id" AND roadmap.user_id = auth.uid()
        ));--> statement-breakpoint
CREATE POLICY "users can delete their own milestone dependencies" ON "milestone_dependencies" AS PERMISSIVE FOR DELETE TO "authenticated" USING (EXISTS (
            SELECT 1 FROM milestones
            JOIN roadmap ON roadmap.id = milestones.roadmap_id
            WHERE milestones.id = "milestone_dependencies"."milestone_id" AND roadmap.user_id = auth.uid()
        ));