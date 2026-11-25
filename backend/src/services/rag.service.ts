import { db } from "../db/client.js";
import { resourceChunks, resourceDocuments } from "../db/schema/resources/schema.js";
import { generateEmbedding } from "../lib/ai/embedding.js";
import { eq, and, cosineDistance, asc } from "drizzle-orm";

export async function retrieveRelevantContext(
    userId: string,
    queryText: string,
    limit: number = 3
): Promise<string[]> {
    if (!queryText || queryText.trim().length === 0) {
        return [];
    }

    const queryEmbedding = await generateEmbedding(queryText.trim(), userId);

    const similarity = cosineDistance(resourceChunks.embedding, queryEmbedding);

    const rows = await db
        .select({
            content: resourceChunks.content,
        })
        .from(resourceChunks)
        .innerJoin(resourceDocuments, eq(resourceChunks.documentId, resourceDocuments.id))
        .where(
            and(
                eq(resourceDocuments.userId, userId),
                eq(resourceDocuments.status, "ready")
            )
        )
        .orderBy(asc(similarity))
        .limit(limit);

    return rows.map((r) => r.content);
}

