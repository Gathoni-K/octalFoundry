import { generateObject, NoObjectGeneratedError } from "ai";
import { mathReviewSchema, type MathReviewGeneration } from "./mathReviewSchema.js";
import { AIProviderError } from "../../../middleware/errorHandler.js";
import { models, MODEL_IDS } from "../../../lib/ai/modelConfig.js";
import { withRetry } from "../../../lib/ai/withRetry.js";
import { trackAIUsage } from "../../../lib/ai/tracker.js";

export async function generateMathReview(
    steps: Array<{ stepNumber: number; content: string }>,
    userId?: string
): Promise<MathReviewGeneration> {
    const stepsBlock = steps
        .map((s) => `Step ${s.stepNumber}: ${s.content}`)
        .join("\n");

    try {
        const { object, usage } = await withRetry(() => generateObject({
            model: models.fastInstruct,
            schema: mathReviewSchema,
            prompt: `You are a supportive mathematics mentor reviewing a student's step-by-step math submission.

Your job is to leave step-anchored, Socratic review comments that guide the student toward reflection and improvement — never to judge, never to reject, never to reveal the answer outright.

Rules:
- Each comment must reference a specific step number from the student's work.
- Frame every comment as a guiding question or a gentle pointer ("What would happen if you reconsidered this step?", "Could you think about what property applies here?"), not as a statement of fault.
- Never use negative language, sarcasm, or any tone that could feel punitive or discouraging.
- If the work is already correct and leaves no meaningful Socratic questions to raise, return an empty comments array — do not fabricate comments.
- Limit yourself to the most meaningful observations; fewer high-quality comments are better than many shallow ones.

Student's steps:
${stepsBlock}`,
        }));
        await trackAIUsage(userId, "hint_generation", MODEL_IDS.fastInstruct, usage);
        return object;
    } catch (err) {
        if (NoObjectGeneratedError.isInstance(err)) {
            throw new AIProviderError("AI could not generate a valid math review for this submission");
        }
        throw new AIProviderError("Math review generation failed");
    }
}
