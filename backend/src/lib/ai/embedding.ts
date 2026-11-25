import { embed } from "ai";
import { models, MODEL_IDS } from "./modelConfig.js";
import { withRetry } from "./withRetry.js";
import { trackAIUsage } from "./tracker.js";
import { AIProviderError } from "../../middleware/errorHandler.js";

export async function generateEmbedding(text: string, userId?: string): Promise<number[]> {
    try {
        const { embedding, usage } = await withRetry(() => embed({
            model: models.embeddings,
            value: text,
        }));
        await trackAIUsage(userId, "embedding", MODEL_IDS.embeddings, usage);
        return embedding;
    } catch (err) {
        console.error("Embedding generation provider error:", err);
        throw new AIProviderError("Failed to generate embedding");
    }
}

