// import { defineConfig } from 'drizzle-kit';
// import dotenv from 'dotenv';

// dotenv.config( { path: './.env' });

// console.log("DB URL IS:", process.env.DATABASE_URL); // <-- ADD THIS LINE

// export default defineConfig({
//     schema: './src/db/schema/index.ts',
//     out: './src/migrations',
//     dialect: 'postgresql',
//     dbCredentials: {
//         url: process.env.DATABASE_URL!,
//     },
// });

import { defineConfig } from 'drizzle-kit';
import dotenv from 'dotenv';

dotenv.config( { path: './.env' });

console.log("DRIZZLE IS USING DIRECT URL:", process.env.DIRECT_URL); 

export default defineConfig({
    schema: './src/db/schema/index.ts',
    out: './src/migrations',
    dialect: 'postgresql',
    dbCredentials: {
        url: process.env.DIRECT_URL!, // <-- Pointing to the new variable
    },
});