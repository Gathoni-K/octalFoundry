import "dotenv/config";

interface EnvConfig {
    nodeEnv: string;
    port: number;
    databaseUrl: string;
    directUrl: string;
    supabaseUrl: string;
    supabaseServiceRoleKey: string;
    supabaseJwtSecret: string;
    cloudFlareApiToken: string;
    cloudFlareAccountId: string;
}

function requireEnv( key: string) : string {
    const value = process.env[key];
    if (!value) {
        throw new Error(`Missing required environment variable: ${key}`);

    }

    return value;
}

export const env: EnvConfig = {
    nodeEnv: process.env.NODE_ENV ?? "development",
    port: Number(process.env.PORT ?? 5000),
    databaseUrl: requireEnv("DATABASE_URL"),
    directUrl: requireEnv("DIRECT_URL"),
    supabaseUrl: requireEnv("SUPABASE_URL"),
    supabaseServiceRoleKey: requireEnv("SUPABASE_SERVICE_ROLE_KEY"),
    supabaseJwtSecret: requireEnv("SUPABASE_JWT_SECRET"),
    cloudFlareAccountId: requireEnv("CLOUDFLARE_ACCOUNT_ID"),
    cloudFlareApiToken: requireEnv("CLOUDFLARE_API_TOKEN"),
}