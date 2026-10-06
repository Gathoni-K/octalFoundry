import { generateObject, NoObjectGeneratedError } from "ai";
import { timetableExtractionSchema, type TimetableExtractionGeneration } from "./timetableExtractionSchema.js";
import { AIProviderError } from "../../../middleware/errorHandler.js";
import { models } from "../../../lib/ai/modelConfig.js";
import { withRetry } from "../../../lib/ai/withRetry.js";

export async function extractTimetable(imageUrl: string): Promise<TimetableExtractionGeneration> {
    try {
        const mediaType = imageUrl.toLowerCase().includes(".png") ? "image/png" : "image/jpeg";
        const { object } = await withRetry(() => generateObject({
        model: models.vision,
        schema: timetableExtractionSchema,
        messages: [
            {
            role: "user",
            content: [
                {
                    type: "text",
                    text: "Extract every class entry from this timetable image. For each entry, read the day, start time, end time, unit/course name, location, and instructor if visible. Classify each entry's type as lecture, lab, or seminar based on the unit name and any contextual clues (e.g. 'Workshop Lab' implies lab, 'Seminar' or small-group discussion implies seminar); use 'other' if the type cannot be confidently inferred — do not guess. Mark your confidence honestly — if any text is unclear, smudged, or ambiguous, use low or medium confidence rather than guessing with false certainty."
                },
                { type: "file", data: imageUrl, mediaType },
            ],
            },
        ],
        }));

        return object;
    } catch (err) {
        console.error("Timetable AI extraction provider error:", err);
        if (NoObjectGeneratedError.isInstance(err)) {
        throw new AIProviderError("AI could not extract a valid timetable structure from the image");
        }
        throw new AIProviderError("Timetable extraction failed");
    }
}