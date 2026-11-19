CREATE TABLE IF NOT EXISTS "industry_recommendation_cache" (
    "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
    "user_id" uuid NOT NULL REFERENCES "public"."users"("id") ON DELETE CASCADE,
    "unit_signature" text NOT NULL,
    "recommendations" jsonb NOT NULL,
    "created_at" timestamptz DEFAULT now() NOT NULL,
    "updated_at" timestamptz DEFAULT now() NOT NULL,
    CONSTRAINT "industry_recommendation_cache_user_signature_unique" UNIQUE ("user_id", "unit_signature")
);

ALTER TABLE "industry_recommendation_cache" ENABLE ROW LEVEL SECURITY;

CREATE POLICY "users can view their own recommendation cache"
    ON "industry_recommendation_cache"
    FOR SELECT
    TO "authenticated"
    USING ("user_id" = auth.uid());

CREATE POLICY "users can insert their own recommendation cache"
    ON "industry_recommendation_cache"
    FOR INSERT
    TO "authenticated"
    WITH CHECK ("user_id" = auth.uid());

CREATE POLICY "users can update their own recommendation cache"
    ON "industry_recommendation_cache"
    FOR UPDATE
    TO "authenticated"
    USING ("user_id" = auth.uid())
    WITH CHECK ("user_id" = auth.uid());

CREATE POLICY "users can delete their own recommendation cache"
    ON "industry_recommendation_cache"
    FOR DELETE
    TO "authenticated"
    USING ("user_id" = auth.uid());
