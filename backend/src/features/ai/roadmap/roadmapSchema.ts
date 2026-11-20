import { z } from "zod";

export const milestoneSchema = z.object({
    title: z.string().describe("Short, industry-relevant milestone name (e.g. 'Data Ingestion & Streaming with Kafka', 'Deep Learning with PyTorch')"),
    description: z.string().describe("Practical explanation of what the engineer will build and master"),
    order: z.number().int().positive().describe("Sequence position, starting at 1"),
    dependsOnOrder: z.array(z.number().int().positive())
        .describe("Order numbers of prerequisite milestones, empty array if none"),
    category: z.string().optional().describe("Tier such as 'Foundations', 'Core Concepts', or 'Production Tools & Projects'"),
    tools: z.array(z.string()).optional().describe("1 to 4 relevant production tools, frameworks, or libraries (e.g. ['PyTorch', 'Docker', 'FastAPI'])"),
    projectIdea: z.string().optional().describe("A 1-sentence hands-on practical project or lab exercise suggestion"),
});

export const roadmapGenerationSchema = z.object({
    milestones: z.array(milestoneSchema),
});

export type GeneratedMilestone = z.infer<typeof milestoneSchema>;
export type RoadmapGeneration = z.infer<typeof roadmapGenerationSchema>;
