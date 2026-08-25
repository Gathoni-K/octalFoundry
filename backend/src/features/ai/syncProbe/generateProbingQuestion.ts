import { generateObject, NoObjectGeneratedError } from "ai";
import { AIProviderError } from "../../../middleware/errorHandler.js";
import { probingQuestionSchema } from "./probeSchema.js";
import { z } from "zod";

export async function generateProbingQuestion(input: {
    milestoneTitle: string;
    milestoneDescription: string;
}): Promise<z.infer<typeof probingQuestionSchema>> {
    try {
        const { object } = await generateObject({
            model: "google/gemini-2.5-flash",
            schema: probingQuestionSchema,
            prompt: `Generate a short concept check-in question for a student.
            
Milestone Title: ${input.milestoneTitle}
Milestone Description: ${input.milestoneDescription}

The question should be a brief, single question designed to verify their understanding of this specific concept without being overly complex.`,
        });
        return object;
    } catch (err) {
        if (NoObjectGeneratedError.isInstance(err)) {
            throw new AIProviderError("AI failed to generate a probing question object");
        }
        throw new AIProviderError("AI provider error during probing question generation");
    }
}
