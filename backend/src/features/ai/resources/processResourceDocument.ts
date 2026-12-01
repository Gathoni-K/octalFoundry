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
import { getResourceErrorMessage, isResourceErrorCode } from "./resourceErrors.js";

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
        console.log(`[Resource] Document ${documentRow.id}: textLength=${text.length}, chunks=${chunks.length}`);

        if (chunks.length === 0) {
            throw new AppError(getResourceErrorMessage("EMPTY_DOCUMENT"), 400, "EMPTY_DOCUMENT");
        }

        const embedStart = Date.now();
        const { embeddings, usage } = await withRetry(() => embedMany({
            model: models.embeddings,
            values: chunks,
        })).catch((err) => {
            console.error("Resource embedding provider error:", err);
            throw new AIProviderError(getResourceErrorMessage("AI_PROVIDER_ERROR"));
        });
        const embedMs = Date.now() - embedStart;
        const rssAfterEmbedMb = (process.memoryUsage().rss / (1024 * 1024)).toFixed(1);
        console.log(`[Resource] Embedded ${documentRow.id}: chunks=${chunks.length}, elapsed=${embedMs}ms, rss=${rssAfterEmbedMb}MB`);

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
            .set({ status: "ready", errorCode: null, errorMessage: null })
            .where(eq(resourceDocuments.id, documentRow.id));

        return documentRow.id;
    } catch (err) {
        console.error(`[Resource] Processing failed for document ${documentRow.id}:`, err instanceof Error ? err.stack ?? err.message : err);
        const errorCode = err instanceof AppError && isResourceErrorCode(err.code)
            ? err.code
            : "PROCESSING_FAILED";
        const errorMessage = getResourceErrorMessage(errorCode);

        await db.update(resourceDocuments)
            .set({ status: "failed", errorCode, errorMessage })
            .where(eq(resourceDocuments.id, documentRow.id))
            .catch((updateErr) => console.error(`Also failed to mark document ${documentRow.id} as failed:`, updateErr));
        
        const statusCode = err instanceof AppError ? err.statusCode : 500;
        throw new AppError(errorMessage, statusCode, errorCode);
    }
}
