import { generateObject, NoObjectGeneratedError } from "ai";
import { AIProviderError } from "../../../middleware/errorHandler.js";
import { probingQuestionSchema } from "./probeSchema.js";
import { z } from "zod";
import { models } from "../../../lib/ai/modelConfig.js";
import { withRetry } from "../../../lib/ai/withRetry.js";

export interface GenerateProbingQuestionInput {
    milestoneTitle: string;
    milestoneDescription: string;
    contextChunks?: string[];
    misconception?: string;
}

export async function generateProbingQuestion(input: GenerateProbingQuestionInput): Promise<z.infer<typeof probingQuestionSchema>> {
    try {
        let prompt = `Generate a short concept check-in question for a student.
            
Milestone Title: ${input.milestoneTitle}
Milestone Description: ${input.milestoneDescription}`;

        if (input.misconception) {
            prompt += `\nIdentified Student Weakness/Misconception: ${input.misconception}
Please target this specific weakness to help the student overcome their misunderstanding.`;
        }

        if (input.contextChunks && input.contextChunks.length > 0) {
            prompt += `\n\nRelevant Context from Student's Uploaded Resources:
${input.contextChunks.map((chunk, i) => `[Excerpt ${i + 1}]:\n${chunk}`).join("\n\n")}

Use the above context from the student's study materials to make the question directly relevant to what they are learning.`;
        }

        prompt += `\n\nThe question should be a brief, single question designed to verify their understanding of this specific concept without being overly complex.`;

        const { object } = await withRetry(() => generateObject({
            model: models.fastInstruct,
            schema: probingQuestionSchema,
            prompt,
        }));
        return object;
    } catch (err) {
        if (NoObjectGeneratedError.isInstance(err)) {
            throw new AIProviderError("AI failed to generate a probing question object");
        }
        throw new AIProviderError("AI provider error during probing question generation");
    }
}
