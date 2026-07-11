import { z } from "zod";

export const milestoneSchema = z.object({
    title: z.string().describe("Short milestone name"),
    description: z.string().describe("What the student will learn or do"),
    order: z.number().int().positive().describe("Sequence position, starting at 1"),
    dependsOnOrder: z.array(z.number().int().positive())
    .describe("Order numbers of prerequisite milestones, empty array if none"),
});

export const roadmapGenerationSchema = z.object({
    milestones: z.array(milestoneSchema),
});


export type GeneratedMilestone = z.infer<typeof milestoneSchema>;
export type RoadmapGeneration = z.infer<typeof roadmapGenerationSchema>;