import { generateObject, NoObjectGeneratedError } from "ai";
import { roadmapGenerationSchema, type RoadmapGeneration } from "./roadmapSchema.js";
import { AIProviderError } from "../../../middlewares/errorHandler.js";

const MAX_MILESTONES = 10;

export async function generateRoadmap(topic: string): Promise<{
    data: RoadmapGeneration;
    wasTruncated: boolean;
}> {
    try {
    const { object } = await generateObject({
        model: 'gemini-2.5-flash',
        schema: roadmapGenerationSchema,
        prompt: `Break down this learning goal into a chronological list of milestones with dependencies, no more than ${MAX_MILESTONES} milestones: ${topic}`,
    });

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