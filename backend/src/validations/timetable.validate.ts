import { z } from 'zod';

export const createTimetableSchema = z.object({
  raw_file_url: z.string().url("Invalid file URL"),  // user_id comes from auth token, not body
});

export const updateTimetableSchema = z.object({
    raw_file_url: z.string().url("Invalid file URL").optional(),
    confirmed: z.boolean().optional(),                 // student confirms OCR result
});

export type CreateTimetableInput = z.infer<typeof createTimetableSchema>;
export type UpdateTimetableInput = z.infer<typeof updateTimetableSchema>;