ALTER TABLE "users" ADD COLUMN IF NOT EXISTS "has_onboarded" boolean NOT NULL DEFAULT false;

