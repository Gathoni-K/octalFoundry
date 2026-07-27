import { generateObject, NoObjectGeneratedError } from "ai";
import { timetableExtractionSchema, type TimetableExtractionGeneration } from "./timetableExtractionSchema.js";
import { AIProviderError } from "../../middlewares/errorHandler.js";

export async function extractTimetable(imageUrl: string): Promise<TimetableExtractionGeneration> {
    try {
        const { object } = await generateObject({
        model: 'google/gemini-2.5-flash',
        schema: timetableExtractionSchema,
        messages: [
            {
            role: "user",
            content: [
                { type: "text", text: "Extract every class entry from this timetable image. For each entry, read the day, start time, end time, unit/course name, and location if visible. Mark your confidence honestly — if any text is unclear, smudged, or ambiguous, use low or medium confidence rather than guessing with false certainty." },
                { type: "image", image: imageUrl },
            ],
            },
        ],
        });

        return object;
    } catch (err) {
        if (NoObjectGeneratedError.isInstance(err)) {
        throw new AIProviderError("AI could not extract a valid timetable structure from the image");
        }
        throw new AIProviderError("Timetable extraction failed");
    }
}