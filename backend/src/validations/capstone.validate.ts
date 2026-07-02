import { z } from "zod";

export const createCapstoneSchema = z.object({
  user_id: z.string().uuid(),
  track_id: z.string().uuid(),
});

export const freezeCapstoneSchema = z.object({
  user_id: z.string().uuid(),
  debt_log_id: z.string().uuid(),
  freeze_reason: z.string(),
});

export const unfreezeCapstoneSchema = z.object({
  user_id: z.string().uuid(),
  makeup_session_id: z.string().uuid(),
});
