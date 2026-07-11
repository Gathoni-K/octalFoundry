import { z } from "zod";

export const timetableSchema = z.object({
  user_id: z.string().uuid(),
  session_type: z.enum(['concept_sync', 'foundry_sprint']),
  duration_minutes: z.number().int(),
  is_optional: z.boolean(),
  scheduled_for: z.string().datetime(),
  status: z.enum(['scheduled', 'completed', 'skipped', 'cancelled']).default('scheduled'),
});

export const createTimetableSchema = timetableSchema.refine(
  (data) => {
    if (data.session_type === 'concept_sync') {
      return data.duration_minutes === 5 && data.is_optional === true;
    }
    return true;
  },
  { message: "concept_sync must be exactly 5 minutes and optional" }
).refine(
  (data) => {
    if (data.session_type === 'foundry_sprint') {
      return data.duration_minutes >= 25 && data.is_optional === false;
    }
    return true;
  },
  { message: "foundry_sprint must be at least 25 minutes and mandatory" }
);

export const updateTimetableSchema = createTimetableSchema.partial();
