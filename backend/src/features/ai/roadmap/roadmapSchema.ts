import { z } from "zod";

export const milestoneSchema = z.object({
    title: z.string().describe("Short milestone name"),
    description: z.string().describe("What the student will learn or do"),
    order: z.number().int().positive().describe("Sequence position, starting at 1"),
    dependsOnOrder: z.array(z.number().int().positive())
    .describe("Order numbers of prerequisite milestones, empty array if none"),
    category: z.string().optional().describe("Tier or category, e.g. 'Foundations', 'Core Concepts', 'Production Tools'"),
    tools: z.array(z.string()).optional().describe("Recommended production libraries, tools, frameworks or packages"),
    projectIdea: z.string().optional().describe("A practical project idea or lab exercise to apply this milestone"),
});

export const roadmapGenerationSchema = z.object({
    milestones: z.array(milestoneSchema),
});


export type GeneratedMilestone = z.infer<typeof milestoneSchema>;
export type RoadmapGeneration = z.infer<typeof roadmapGenerationSchema>;