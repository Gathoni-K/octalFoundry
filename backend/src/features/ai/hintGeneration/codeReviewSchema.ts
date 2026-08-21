import { z } from "zod";

export const codeReviewSchema = z.object({
  comments: z.array(z.object({
    lineNumber: z.number().int().positive().describe("The line number this comment refers to"),
    comment: z.string().describe(
      "A Socratic, encouraging comment pointing toward improvement — never a rejection, never harsh, always constructive. Ask a guiding question or point out what to consider, don't just state what's wrong."
    ),
  })).describe("Line-anchored review comments. Return an empty array if the code needs no comments."),
});

export type CodeReviewGeneration = z.infer<typeof codeReviewSchema>;