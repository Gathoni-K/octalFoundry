import { z } from "zod";

export const probingQuestionSchema = z.object({
    question: z.string().describe("A single, specific question designed to check if the student understands the milestone concept."),
});

export const probeEvaluationSchema = z.object({
    assessment: z.enum(["solid", "partial", "weak"]).describe("The assessment of the student's understanding based on their response."),
    remark: z.string().describe("A single follow-up remark shown to a student after answering a check-in question. This must be encouraging and supportive."),
});
