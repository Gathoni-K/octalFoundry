import { db } from "../../../db/client.js";
import { resourceDocuments, resourceChunks } from "../../../db/schema/resources/schema.js";
import { extractDocumentContent } from "./extractDocumentContent.js";
import { chunkText } from "./chunkText.js";
import { embedMany } from "ai";
import { models, MODEL_IDS } from "../../../lib/ai/modelConfig.js";
import { withRetry } from "../../../lib/ai/withRetry.js";
import { trackAIUsage } from "../../../lib/ai/tracker.js";
import { AppError, AIProviderError } from "../../../middleware/errorHandler.js";
import { eq } from "drizzle-orm";

export async function processResourceDocument(
    userId: string,
    title: string,
    sourceFilePath: string
): Promise<string> {
    const [documentRow] = await db.insert(resourceDocuments)
        .values({ userId, title, sourceFilePath, status: "processing" })
        .returning();

    try {
        const text = await extractDocumentContent(sourceFilePath);
        const chunks = chunkText(text);

        if (chunks.length === 0) {
            throw new AppError("No extractable text found in document", 400, "EMPTY_DOCUMENT");
        }

        const { embeddings, usage } = await withRetry(() => embedMany({
            model: models.embeddings,
            values: chunks,
        })).catch((err) => {
            console.error("Resource embedding provider error:", err);
            throw new AIProviderError("Failed to generate embeddings for document chunks");
        });

        await trackAIUsage(userId, "embedding", MODEL_IDS.embeddings, usage);

        await db.insert(resourceChunks).values(
            chunks.map((chunk, i) => ({
                documentId: documentRow.id,
                chunkIndex: i,
                content: chunk,
                embedding: embeddings[i],
            }))
        );

        await db.update(resourceDocuments)
            .set({ status: "ready" })
            .where(eq(resourceDocuments.id, documentRow.id));

        return documentRow.id;
    } catch (err) {
        await db.update(resourceDocuments)
            .set({ status: "failed" })
            .where(eq(resourceDocuments.id, documentRow.id))
            .catch((updateErr) => console.error(`Also failed to mark document ${documentRow.id} as failed:`, updateErr));
        
        if (err instanceof AppError) throw err;
        throw new AppError("Failed to process resource document", 500, "DOCUMENT_PROCESSING_ERROR");
    }
}
