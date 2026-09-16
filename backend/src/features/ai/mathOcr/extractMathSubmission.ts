import { generateObject, NoObjectGeneratedError } from "ai";
import { mathExtractionSchema, type MathExtractionGeneration } from "./mathExtractionSchema.js";
import { AIProviderError } from "../../../middleware/errorHandler.js";
import { models } from "../../../lib/ai/modelConfig.js";
import { withRetry } from "../../../lib/ai/withRetry.js";

export async function extractMathSubmission(imageUrl: string): Promise<MathExtractionGeneration> {
    try {
        const { object } = await withRetry(() => generateObject({
            model: models.vision,
            schema: mathExtractionSchema,
            messages: [
                {
                    role: "user",
                    content: [
                        {
                            type: "text",
                            text: "Extract every mathematical step from this submission. Transcribe exactly what the student wrote, step by step. Do not solve or correct the math. If handwriting is illegible, mark confidence as low or medium instead of guessing."
                        },
                        { type: "image", image: imageUrl }
                    ]
                }
            ]
        }));
        return object;
    } catch (err) {
        if (NoObjectGeneratedError.isInstance(err)) {
            throw new AIProviderError("AI could not extract a valid math step structure from the image");
        }
        throw new AIProviderError("Math extraction failed");
    }
}
