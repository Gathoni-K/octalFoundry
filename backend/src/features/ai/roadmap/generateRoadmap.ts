import { generateObject, NoObjectGeneratedError } from "ai";
import { roadmapGenerationSchema, type RoadmapGeneration } from "./roadmapSchema.js";
import { AIProviderError } from "../../../middleware/errorHandler.js";
import { models, MODEL_IDS } from "../../../lib/ai/modelConfig.js";
import { withRetry } from "../../../lib/ai/withRetry.js";
import { trackAIUsage } from "../../../lib/ai/tracker.js";

const MAX_MILESTONES = 10;

export async function generateRoadmap(topic: string, userId?: string): Promise<{
    data: RoadmapGeneration;
    wasTruncated: boolean;
}> {
    const prompt = `You are an elite industry tech lead and engineering mentor. Create a practical, project-based engineering roadmap for mastering ${topic}.
Assume the student already possesses foundational university mathematics and theory. Focus strictly on production engineering skills, industry frameworks, design patterns, and hands-on projects.
Do NOT generate theoretical university courses or abstract classroom math (e.g., do NOT output "Group Theory", "Calculus I", or "Abstract Algebra"). Focus purely on practical industry skills and engineering projects.

Break this career path down into a chronological list of practical milestones with dependencies, no more than ${MAX_MILESTONES} milestones.
For each milestone include:
- title: Short, industry-relevant milestone name (e.g. "Data Ingestion & Streaming with Kafka", "Deep Learning with PyTorch", "Production API Deployment")
- description: Clear, practical explanation of what the engineer will build and master
- order: Step number starting at 1
- dependsOnOrder: Order numbers of prerequisite milestones (empty array [] for initial foundations)
- category: A tier such as "Foundations", "Core Concepts", or "Production Tools & Projects"
- tools: 1 to 3 relevant real-world tools, frameworks, or libraries (e.g. ["PyTorch", "NumPy", "Docker"])
- projectIdea: A 1-sentence hands-on practical project or lab exercise suggestion (e.g. "Build an end-to-end sentiment classification API deployed on Docker").`;

    try {
        let generatedObject: RoadmapGeneration | undefined;

        // Try primary reasoning model with retry
        try {
            const { object, usage } = await withRetry(() => generateObject({
                model: models.reasoning,
                schema: roadmapGenerationSchema,
                maxOutputTokens: 4096,
                prompt,
            }));
            await trackAIUsage(userId, "roadmap_generation", MODEL_IDS.reasoning, usage);
            generatedObject = object;
        } catch (primaryErr) {
            if (NoObjectGeneratedError.isInstance(primaryErr)) {
                throw primaryErr;
            }
            console.warn("Primary reasoning model failed for roadmap, attempting fallback to fastInstruct:", primaryErr);
            // Fall back to fastInstruct (Llama 3.3 70B) for reliable, fast generation
            const fallbackRes = await withRetry(() => generateObject({
                model: models.fastInstruct,
                schema: roadmapGenerationSchema,
                maxOutputTokens: 4096,
                prompt,
            }));
            await trackAIUsage(userId, "roadmap_generation", MODEL_IDS.fastInstruct, fallbackRes?.usage);
            generatedObject = fallbackRes?.object;
        }

        if (!generatedObject || !Array.isArray(generatedObject.milestones)) {
            throw new AIProviderError(`AI returned an invalid roadmap structure for topic: ${topic}`);
        }

        const wasTruncated = generatedObject.milestones.length > MAX_MILESTONES;
        const milestones = wasTruncated
            ? generatedObject.milestones.slice(0, MAX_MILESTONES)
            : generatedObject.milestones;

        if (wasTruncated) {
            console.warn(`Roadmap for "${topic}" truncated from ${generatedObject.milestones.length} to ${MAX_MILESTONES} milestones`);
        }

        return { data: { milestones }, wasTruncated };
    } catch (err: any) {
        if (NoObjectGeneratedError.isInstance(err)) {
            throw new AIProviderError(`AI returned an invalid roadmap structure for topic: ${topic}`);
        }
        if (err instanceof AIProviderError) {
            throw err;
        }
        throw new AIProviderError(err?.message || "AI roadmap generation failed");
    }
}
