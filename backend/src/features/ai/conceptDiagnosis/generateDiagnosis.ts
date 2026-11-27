import { generateObject, NoObjectGeneratedError } from "ai";
import { diagnosisGenerationSchema, type DiagnosisGeneration } from "./diagnosisSchema.js";
import { AIProviderError } from "../../../middleware/errorHandler.js";
import { models, MODEL_IDS } from "../../../lib/ai/modelConfig.js";
import { withRetry } from "../../../lib/ai/withRetry.js";
import { trackAIUsage } from "../../../lib/ai/tracker.js";

export interface PriorSubmission {
    attemptNumber: number;
    content: string | null;
    route: string;
}

export interface PriorDiagnosis {
    misconception: string;
    confidence: string;
    createdAt: Date;
}

const MAX_SUBMISSION_HISTORY = 5;

export async function generateDiagnosis(
    problemStatement: string,
    submissionHistory: PriorSubmission[],
    priorDiagnoses: PriorDiagnosis[],
    milestoneContext?: { title: string; description: string },
    userId?: string
): Promise<DiagnosisGeneration> {
    const recentSubmissions = submissionHistory.slice(-MAX_SUBMISSION_HISTORY);

    const historyText = recentSubmissions
        .map((s) => `Attempt ${s.attemptNumber} (${s.route}):\n${s.content ?? "[transcription pending or unavailable]"}`)
        .join("\n\n---\n\n");

    const priorDiagnosesText = priorDiagnoses.length > 0
        ? priorDiagnoses
            .map((d) => `Previously diagnosed (${d.confidence} confidence): ${d.misconception}`)
            .join("\n")
        : "No prior diagnoses for this problem.";

    const milestoneSection = milestoneContext
        ? `Target Learning Milestone: "${milestoneContext.title}"\nMilestone Syllabus Context: ${milestoneContext.description}\n\n`
        : "";

    try {
        const { object, usage } = await withRetry(() => generateObject({
            model: models.reasoning,
            schema: diagnosisGenerationSchema,
            maxOutputTokens: 4096,
            prompt: `A student is working on this problem:\n${problemStatement}\n\n${milestoneSection}Their submission history (most recent ${recentSubmissions.length} attempts):\n${historyText}\n\n${priorDiagnosesText}\n\nDiagnose the specific conceptual misunderstanding causing their current mistake. Be precise about what they misunderstand relative to the target milestone concept, not just that they're wrong. If prior diagnoses exist, note whether this is a persisting or evolving issue.`,
        }));

        await trackAIUsage(userId, "diagnosis", MODEL_IDS.reasoning, usage);

        return object;
    } catch (err) {
        console.error("Diagnosis generation provider error:", err);
        // Fallback to fastInstruct if reasoning model call fails
        try {
            console.warn("Attempting fallback to fastInstruct for diagnosis generation...");
            const { object: fallbackObj, usage: fallbackUsage } = await withRetry(() => generateObject({
                model: models.fastInstruct,
                schema: diagnosisGenerationSchema,
                maxOutputTokens: 4096,
                prompt: `A student is working on this problem:\n${problemStatement}\n\n${milestoneSection}Their submission history (most recent ${recentSubmissions.length} attempts):\n${historyText}\n\n${priorDiagnosesText}\n\nDiagnose the specific conceptual misunderstanding causing their current mistake. Be precise about what they misunderstand relative to the target milestone concept, not just that they're wrong. If prior diagnoses exist, note whether this is a persisting or evolving issue.`,
            }));
            await trackAIUsage(userId, "diagnosis", MODEL_IDS.fastInstruct, fallbackUsage);
            return fallbackObj;
        } catch (fallbackErr) {
            console.error("Diagnosis fallback also failed:", fallbackErr);
            if (NoObjectGeneratedError.isInstance(err) || NoObjectGeneratedError.isInstance(fallbackErr)) {
                throw new AIProviderError("AI returned an invalid diagnosis structure");
            }
            throw new AIProviderError("Diagnosis generation failed");
        }
    }
}