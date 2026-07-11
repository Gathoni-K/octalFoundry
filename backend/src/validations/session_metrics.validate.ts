import { z } from "zod";

export const socraticInteractionSchema = z.object({
  hint: z.string(),
  response: z.string(),
  time_taken_seconds: z.number().int(),
});

export const createSessionMetricsSchema = z.object({
  session_id: z.string().uuid(),
  hints_given_count: z.number().int().min(0),
  code_iterations_count: z.number().int().min(0),
  resolved_independently: z.boolean(),
  time_to_resolution_seconds: z.number().int().nullable(),
  socratic_interactions: z.array(socraticInteractionSchema),
});
