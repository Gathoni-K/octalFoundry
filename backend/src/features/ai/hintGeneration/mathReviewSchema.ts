import { z } from "zod";

export const mathReviewSchema = z.object({
    comments: z.array(z.object({
        stepNumber: z.number().int().positive().describe("The step number this comment refers to"),
        comment: z.string().describe(
            "A Socratic, encouraging comment pointing toward reflection on this step — never a rejection, never harsh, always constructive. Ask a guiding question or point out what to consider, don't just state what's wrong."
        ),
    })).describe("Step-anchored review comments. Return an empty array if the steps need no comments."),
});

export type MathReviewGeneration = z.infer<typeof mathReviewSchema>;
