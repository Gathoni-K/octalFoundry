import postgres from "postgres";
import { drizzle } from "drizzle-orm/postgres-js";
import { env } from "../config/env.js";
import * as schema from "./schema/index.js";


const queryClient = postgres(env.databaseUrl, {
    prepare: false,
});

export const db = drizzle(queryClient, { schema });