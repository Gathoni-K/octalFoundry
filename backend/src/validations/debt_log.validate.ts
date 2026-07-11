import { z } from "zod";

export const createDebtLogSchema = z.object({
  user_id: z.string().uuid(),
  consecutive_skip_count: z.number().int().min(0),
  holiday_mode_active: z.boolean(),
  session_ids: z.array(z.string().uuid()),
});

export const processSkippedSessionSchema = z.object({
  user_id: z.string().uuid(),
  session_id: z.string().uuid(),
  is_holiday_mode: z.boolean(),
});

export const processCompletedSessionSchema = z.object({
  user_id: z.string().uuid(),
});
