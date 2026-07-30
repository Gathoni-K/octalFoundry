import dotenv from 'dotenv';

dotenv.config();

const required = [
    'DATABASE_URL',
    'SUPABASE_URL',
    'SUPABASE_ANON_KEY',
    'SUPABASE_SERVICE_ROLE_KEY',
    'SUPABASE_JWT_SECRET',
]

for (const key of required) {
    if(!process.env[key]) {
        throw new Error("Missing environement variables");
    }
}

