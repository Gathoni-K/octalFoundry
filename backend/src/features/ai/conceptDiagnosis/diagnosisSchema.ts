import { z } from "zod";

export const diagnosisGenerationSchema = z.object({
    misconception: z.string().describe("A clear, specific explanation of the conceptual gap causing the student's mistake"),
    confidence: z.enum(["low", "medium", "high"]).describe(
        "How certain you are this diagnosis is correct, based on how clearly the evidence points to this specific misconception"
    ),
    evidence: z.string().describe("What specifically in the student's submission(s) supports this diagnosis"),
});

export type DiagnosisGeneration = z.infer<typeof diagnosisGenerationSchema>;