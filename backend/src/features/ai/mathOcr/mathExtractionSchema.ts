import { z } from "zod";

export const mathExtractionSchema = z.object({
    steps: z.array(z.object({
        stepNumber: z.number().int().positive(),
        content: z.string().describe("The transcribed mathematical content of that step. Transcribe what the student wrote; do not evaluate correctness."),
        confidence: z.enum(["low", "medium", "high"]).describe("Report honest uncertainty on illegible handwriting rather than guess.")
    }))
});
export type MathExtractionGeneration = z.infer<typeof mathExtractionSchema>;
