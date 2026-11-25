import { generateObject, NoObjectGeneratedError } from "ai";
import { codeReviewSchema, type CodeReviewGeneration } from "./codeReviewSchema.js";
import { AIProviderError } from "../../../middleware/errorHandler.js";
import { models, MODEL_IDS } from "../../../lib/ai/modelConfig.js";
import { withRetry } from "../../../lib/ai/withRetry.js";
import { trackAIUsage } from "../../../lib/ai/tracker.js";

export async function generateCodeReview(
    content: string,
    language: string,
    userId?: string
): Promise<CodeReviewGeneration> {
    try {
        const { object, usage } = await withRetry(() => generateObject({
            model: models.fastInstruct,
            schema: codeReviewSchema,
            prompt: `You are a supportive engineering mentor reviewing a student's ${language} code submission.

Your job is to leave line-anchored, Socratic review comments that guide the student toward reflection and improvement — never to judge, never to reject, never to reveal the answer outright.

Rules:
- Each comment must reference a specific line number from the student's code.
- Frame every comment as a guiding question or a gentle pointer ("What would happen if…?", "Could you think about what this returns when…?"), not as a statement of fault.
- Never use negative language, sarcasm, or any tone that could feel punitive or discouraging.
- If the code is already clean, well-structured, and leaves no meaningful Socratic questions to raise, return an empty comments array — do not fabricate comments.
- Limit yourself to the most meaningful observations; fewer high-quality comments are better than many shallow ones.

Student's ${language} code:
\`\`\`${language}
${content}
\`\`\``,
        }));
        await trackAIUsage(userId, "hint_generation", MODEL_IDS.fastInstruct, usage);
        return object;
    } catch (err) {
        if (NoObjectGeneratedError.isInstance(err)) {
            throw new AIProviderError("AI could not generate a valid code review for this submission");
        }
        throw new AIProviderError("Code review generation failed");
    }
}
