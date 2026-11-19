import { generateObject, NoObjectGeneratedError } from "ai";
import { roadmapGenerationSchema, type RoadmapGeneration } from "./roadmapSchema.js";
import { AIProviderError } from "../../../middleware/errorHandler.js";
import { models } from "../../../lib/ai/modelConfig.js";
import { withRetry } from "../../../lib/ai/withRetry.js";

const MAX_MILESTONES = 10;

export async function generateRoadmap(topic: string): Promise<{
    data: RoadmapGeneration;
    wasTruncated: boolean;
}> {
    try {
        const { object } = await withRetry(() => generateObject({
            model: models.reasoning,
            schema: roadmapGenerationSchema,
            maxOutputTokens: 4096,
            prompt: `Break down this learning goal into a chronological list of milestones with dependencies, no more than ${MAX_MILESTONES} milestones: ${topic}.
For each milestone include:
- category: A tier such as "Foundations", "Core Concepts", or "Production Tools"
- tools: 1 to 3 relevant real-world tools, frameworks, or libraries (e.g. ["PyTorch", "NumPy"])
- projectIdea: A 1-sentence hands-on practical project or lab exercise suggestion.`,
        }));

    const wasTruncated = object.milestones.length > MAX_MILESTONES;
        const milestones = wasTruncated
        ? object.milestones.slice(0, MAX_MILESTONES)
        : object.milestones;

        if (wasTruncated) {
        console.warn(`Roadmap for "${topic}" truncated from ${object.milestones.length} to ${MAX_MILESTONES} milestones`);
        }

        return { data: { milestones }, wasTruncated };
    } catch (err) {
        if (NoObjectGeneratedError.isInstance(err)) {
    throw new AIProviderError(`AI returned an invalid roadmap structure for topic: ${topic}`);
    }
    throw new AIProviderError("AI roadmap generation failed");

    }
}