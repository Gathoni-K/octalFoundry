import { z } from 'zod';

const passwordSchema = z.string()
    .min(8, "Password must be at least 8 characters long")
    .max(32, "Password cannot exceed 32 characters")
    .regex(/[a-z]/, "Must contain at least one lowercase letter")
    .regex(/[A-Z]/, "Must contain at least one uppercase letter")
    .regex(/[0-9]/, "Must contain at least one number")
    .regex(/[^a-zA-Z0-9]/, "Must contain at least one special character");

export const createUserSchema = z.object({
    name: z.string().min(1, "Name is required"),
    email: z.string().email("Invalid email address"),
    password: passwordSchema,
    university_id: z.string().uuid("Invalid university ID"),
    calendar_mode: z.enum(["school", "holiday"]).default("school"),
    mode_override: z.enum(["school", "holiday"]).optional().nullable(),
    attachment_status: z.enum(["none", "active", "completed"]).default("none"),
});

export const updateUserSchema = z.object({
    name: z.string().min(1).optional(),
    calendar_mode: z.enum(["school", "holiday"]).optional(),
    mode_override: z.enum(["school", "holiday"]).optional().nullable(),
    attachment_status: z.enum(["none", "active", "completed"]).optional(),
    university_id: z.string().uuid().optional(),
    }).refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one field must be provided for update" }
    );

export const loginSchema = z.object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(1, "Password is required"),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type LoginInput = z.infer<typeof loginSchema>;