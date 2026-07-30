import { z } from "zod";

export const timetableExtractionSchema = z.object({
    entries: z.array(z.object({
        dayOfWeek: z.enum([
            "monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday"
        ]),
        startTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
        endTime: z.string().regex(/^([01]\d|2[0-3]):([0-5]\d)$/),
        unitName: z.string().describe("The name or code of the unit/course"),
        location: z.string().nullable().describe("The location of the class, if visible"),
        instructor: z.string().nullable().describe("The instructor's name, if visible on the timetable"),
        moduleType: z.enum(["lecture", "lab", "seminar", "other"]).describe(
            "Classify the type of class based on the unit name, room type, or other context. Use 'other' if it cannot be confidently determined — do not guess."
        ),
        certainty: z.enum(["low", "medium", "high"]).describe("Confidence level of the extracted information"),
    })).describe("An array of class entries extracted from the timetable"),
});

export type TimetableExtractionGeneration = z.infer<typeof timetableExtractionSchema>;