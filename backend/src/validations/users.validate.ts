import { z } from 'zod';

export const createUserSchema = z.object({
    id: z.string().uuid("Invalid user ID"),
    displayName: z.string().min(1, "Display name is required"),
    email: z.string().email("Invalid email address"),
    role: z.enum(["student", "admin", "publicViewer"]).optional(),
    calendarMode: z.enum(["school", "holiday"]).optional(),
});

export const updateUserSchema = z.object({
    displayName: z.string().min(1).optional(),
    calendarMode: z.enum(["school", "holiday"]).optional(),
    role: z.enum(["student", "admin", "publicViewer"]).optional(),
}).refine(
    (data) => Object.keys(data).length > 0,
    { message: "At least one field must be provided for update" }
);

export const loginSchema = z.object({
    email: z.string().email("Invalid email address"),
    password: z.string().min(1, "Password is required"),
});

export const updateCalendarModeSchema = z.object({
    mode: z.enum(["school", "holiday"]),
}).strict();

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
