import { generateObject, NoObjectGeneratedError } from "ai";
import { AIProviderError } from "../../../middleware/errorHandler.js";
import { probeEvaluationSchema } from "./probeSchema.js";
import { z } from "zod";
import { models } from "../../../lib/ai/modelConfig.js";
import { withRetry } from "../../../lib/ai/withRetry.js";

export async function evaluateProbeResponse(input: {
    question: string;
    response: string;
}): Promise<z.infer<typeof probeEvaluationSchema>> {
    try {
        const { object } = await withRetry(() => generateObject({
            model: models.fastInstruct,
            schema: probeEvaluationSchema,
            prompt: `Evaluate the student's response to the concept check-in question.
            
Question: ${input.question}
Student Response: ${input.response}

Assess if the student's understanding is "solid", "partial", or "weak", and provide a brief encouraging remark to show the student.`,
        }));
        return object;
    } catch (err) {
        if (NoObjectGeneratedError.isInstance(err)) {
            throw new AIProviderError("AI failed to evaluate the probe response object");
        }
        throw new AIProviderError("AI provider error during probe response evaluation");
    }
}
