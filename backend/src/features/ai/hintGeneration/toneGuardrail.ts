import { z } from "zod";
import { generateObject, NoObjectGeneratedError } from "ai";
import { AIProviderError } from "../../../middleware/errorHandler.js";
import { models, MODEL_IDS } from "../../../lib/ai/modelConfig.js";
import { withRetry } from "../../../lib/ai/withRetry.js";
import { trackAIUsage } from "../../../lib/ai/tracker.js";

const NEGATIVE_PATTERNS = /\b(wrong|incorrect|bad|terrible|stupid|awful|never|always|fail|broken)\b/i;

function quickToneCheck(commentsText: string): boolean {
    return !NEGATIVE_PATTERNS.test(commentsText);
}

export const toneGuardrailSchema = z.object({
    passed: z.boolean().describe(
        "true if the comments are safe to show a student — Socratic, encouraging, and free of punitive or answer-revealing language. false if any comment is harsh, discouraging, judgmental, or reveals the solution outright."
    ),
    reason: z.string().describe(
        "A brief explanation of why the comments passed or failed the tone check. If passed, confirm the tone is supportive. If failed, identify the specific concern."
    ),
});

export type ToneGuardrailResult = z.infer<typeof toneGuardrailSchema>;

export async function checkReviewTone(
    comments: Array<{ lineNumber: number; comment: string }>,
    userId?: string
): Promise<ToneGuardrailResult> {
    // An empty comment set is trivially safe, no AI call needed.
    if (comments.length === 0) {
        return { passed: true, reason: "No comments to evaluate." };
    }

    const commentBlock = comments
        .map((c) => `Line ${c.lineNumber}: ${c.comment}`)
        .join("\n");

    if (quickToneCheck(commentBlock)) {
        return { passed: true, reason: "Passed quick heuristic check." };
    }

    try {
        const { object, usage } = await withRetry(() => generateObject({
            model: models.guardrail,
            schema: toneGuardrailSchema,
            prompt: `You are a tone safety reviewer for an educational coding platform aimed at learners.

Evaluate the following code review comments. They should be shown to a student ONLY if they are:
1. Socratic and encouraging — phrased as guiding questions or gentle observations.
2. Free of harsh, punitive, sarcastic, or discouraging language.
3. Not revealing the solution or direct answer to the student.

If ALL comments meet these criteria, set passed = true.
If ANY comment is punitive, discouraging, or answer-revealing, set passed = false.

Comments to evaluate:
${commentBlock}`,
        }));
        await trackAIUsage(userId, "tone_guardrail", MODEL_IDS.guardrail, usage);
        return object;
    } catch (err) {
        if (NoObjectGeneratedError.isInstance(err)) {
            throw new AIProviderError("AI could not evaluate the tone of the generated review comments");
        }
        throw new AIProviderError("Tone guardrail check failed");
    }
}

export async function checkMathReviewTone(
    comments: Array<{ stepNumber: number; comment: string }>,
    userId?: string
): Promise<ToneGuardrailResult> {
    if (comments.length === 0) {
        return { passed: true, reason: "No comments to evaluate." };
    }

    const commentBlock = comments
        .map((c) => `Step ${c.stepNumber}: ${c.comment}`)
        .join("\n");

    if (quickToneCheck(commentBlock)) {
        return { passed: true, reason: "Passed quick heuristic check." };
    }

    try {
        const { object, usage } = await withRetry(() => generateObject({
            model: models.guardrail,
            schema: toneGuardrailSchema,
            prompt: `You are a tone safety reviewer for an educational mathematics platform aimed at learners.

Evaluate the following math review comments. They should be shown to a student ONLY if they are:
1. Socratic and encouraging — phrased as guiding questions or gentle observations.
2. Free of harsh, punitive, sarcastic, or discouraging language.
3. Not revealing the solution or direct answer to the student.

If ALL comments meet these criteria, set passed = true.
If ANY comment is punitive, discouraging, or answer-revealing, set passed = false.

Comments to evaluate:
${commentBlock}`,
        }));
        await trackAIUsage(userId, "tone_guardrail", MODEL_IDS.guardrail, usage);
        return object;
    } catch (err) {
        if (NoObjectGeneratedError.isInstance(err)) {
            throw new AIProviderError("AI could not evaluate the tone of the generated math review comments");
        }
        throw new AIProviderError("Tone guardrail check failed");
    }
}

export async function checkRemarkTone(remark: string, userId?: string): Promise<ToneGuardrailResult> {
    if (quickToneCheck(remark)) {
        return { passed: true, reason: "Passed quick heuristic check." };
    }

    try {
        const { object, usage } = await withRetry(() => generateObject({
            model: models.guardrail,
            schema: toneGuardrailSchema,
            prompt: `You are a tone safety reviewer for an educational coding platform aimed at learners.

Evaluate the following follow-up remark. It should be shown to a student ONLY if it is:
1. Socratic and encouraging — phrased as guiding questions or gentle observations.
2. Free of harsh, punitive, sarcastic, or discouraging language.
3. Not revealing the solution or direct answer to the student.

If the remark meets these criteria, set passed = true.
If the remark is punitive, discouraging, or answer-revealing, set passed = false.

Remark to evaluate:
${remark}`,
        }));
        await trackAIUsage(userId, "tone_guardrail", MODEL_IDS.guardrail, usage);
        return object;
    } catch (err) {
        if (NoObjectGeneratedError.isInstance(err)) {
            throw new AIProviderError("AI could not evaluate the tone of the generated remark");
        }
        throw new AIProviderError("Tone guardrail check failed");
    }
}
