import { embed } from "ai";
import { models } from "./modelConfig.js";
import { withRetry } from "./withRetry.js";
import { AIProviderError } from "../../middleware/errorHandler.js";

export async function generateEmbedding(text: string): Promise<number[]> {
    try {
        const { embedding } = await withRetry(() => embed({
            model: models.embeddings,
            value: text,
        }));
        return embedding;
    } catch (err) {
        console.error("Embedding generation provider error:", err);
        throw new AIProviderError("Failed to generate embedding");
    }
}

