import { z } from "zod";

export const mathExtractionSchema = z.object({
    steps: z.array(z.object({
        stepNumber: z.number().int().positive(),
        content: z.string().describe("The transcribed mathematical content of that step. Transcribe what the student wrote; do not evaluate correctness."),
        confidence: z.enum(["low", "medium", "high"]).describe("Report honest uncertainty on illegible handwriting rather than guess.")
    })),
    diagnosis: z.object({
        misconception: z.string().describe("A clear, specific explanation of the conceptual gap causing the student's mistake, or 'No misconception detected' if correct."),
        confidence: z.enum(["low", "medium", "high"]).describe("How certain you are this diagnosis is correct, based on the written steps."),
        evidence: z.string().describe("What specifically in the student's submission supports this diagnosis."),
    }).optional(),
    isFallback: z.boolean().optional(),
});
export type MathExtractionGeneration = z.infer<typeof mathExtractionSchema>;
