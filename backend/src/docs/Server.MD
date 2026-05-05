# SETTING UP OUR BACKEND.

## 1.Initial setup.

-The following variables are needed:

    DATABASE_URL=connection string provided on Supabase
    SUPABASE_URL=projectURL
    SUPABASE_ANON_KEY=
    SUPABASE_SERVICE_ROLE_KEY=
    SUPABASE_JWT_SECRET=pasteTheLegacyJWTSecretHere

-Update the ts.config.json to contain the code below:

    {
    "compilerOptions": {
        "target": "ES2020",
        "module": "nodenext",
        "moduleResolution": "nodenext",
        "outDir": "./dist",
        "rootDir": "./src",
        "strict": true,
        "skipLibCheck": true,
        "esModuleInterop": true
    },
    "include": ["src/**/*", "drizzle.config.ts"],
    "exclude": ["node_modules", "dist"]
    }


## 2.Defining our Tables.

-After all the tables have been defined, export them in one 'index.ts' file.

-The the index.ts file at the root of the db folder is where we register our db, the template for this would be:

    import { drizzle } from 'drizzle-orm/postgres-js';
    import postgres from 'postgres';
    import * as dotenv from 'dotenv';
    import * as schema from './schema/index.js';

    dotenv.config();

    const client = postgres(process.env.DATABASE_URL!, { prepare: false });
    export const db = drizzle(client, { schema });


-Then proceed to run the migrations.

