import { pgTable, pgPolicy, uuid, text, integer, customType } from "drizzle-orm/pg-core";
import { sql } from "drizzle-orm";
import { authenticatedRole } from "../users.js";
import { resourceDocuments } from "./resourceDocuments.js";

const vector = customType<{ data: number[]; driverData: string }>({
    dataType() {
        return "vector(768)";
    },
    toDriver(value: number[]): string {
        return JSON.stringify(value);
    },
});

export const resourceChunks = pgTable("resource_chunks", {
    id: uuid().primaryKey().defaultRandom().notNull(),
    documentId: uuid("document_id").notNull().references(() => resourceDocuments.id, { onDelete: "cascade" }),
    chunkIndex: integer("chunk_index").notNull(),
    content: text("content").notNull(),
    embedding: vector("embedding").notNull(),
}, (t) => [
    pgPolicy("users can view chunks of their own documents", {
        for: "select", to: authenticatedRole,
        using: sql`EXISTS (SELECT 1 FROM resource_documents WHERE resource_documents.id = ${t.documentId} AND resource_documents.user_id = auth.uid())`,
    }),
]).enableRLS();
