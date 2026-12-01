import { pgTable, pgEnum, pgPolicy, uuid, text, timestamp } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { authenticatedRole, users } from "../users.js";

export const resourceStatusEnum = pgEnum("resource_status", ["processing", "ready", "failed"]);

export const resourceDocuments = pgTable("resource_documents", {
    id: uuid().primaryKey().defaultRandom().notNull(),
    userId: uuid("user_id").notNull().references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    sourceFilePath: text("source_file_path").notNull(),
    status: resourceStatusEnum("status").notNull().default("processing"),
    errorCode: text("error_code"),
    errorMessage: text("error_message"),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
}, (t) => [
    pgPolicy("users can insert their own documents", {
        for: "insert", to: authenticatedRole,
        withCheck: sql`${t.userId} = auth.uid()`,
    }),
    pgPolicy("users can view their own documents", {
        for: "select", to: authenticatedRole,
        using: sql`${t.userId} = auth.uid()`,
    }),
]).enableRLS();
