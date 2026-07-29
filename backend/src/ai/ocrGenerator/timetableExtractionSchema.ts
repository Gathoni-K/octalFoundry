import { z } from "zod";

export const timetableExtractionSchema = z.object({
    entries: z.array(z.object({
        dayOfWeek: z.enum([
            "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"
        ]),
        startTime: z.string().describe("The start time of the class in HH:MM format (24-hour)"),
        endTime: z.string().describe("The end time of the class in HH:MM format (24-hour)"),
        unitName: z.string().describe("The name or code of the unit/course"),
        location: z.string().optional().describe("The location of the class, if visible"),
        instructor: z.string().optional().describe("The instructor's name, if visible on the timetable"),
        moduleType: z.enum(["lecture", "lab", "seminar", "other"]).describe(
            "Classify the type of class based on the unit name, room type, or other context. Use 'other' if it cannot be confidently determined — do not guess."
        ),
        confidence: z.enum(["low", "medium", "high"]).describe("Confidence level of the extracted information"),
    })).describe("An array of class entries extracted from the timetable"),
});

export type TimetableExtractionGeneration = z.infer<typeof timetableExtractionSchema>;