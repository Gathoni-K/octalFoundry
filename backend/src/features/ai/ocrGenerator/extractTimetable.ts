import { generateObject, NoObjectGeneratedError } from "ai";
import { timetableExtractionSchema, type TimetableExtractionGeneration } from "./timetableExtractionSchema.js";
import { AIProviderError } from "../../../middleware/errorHandler.js";
import { models } from "../../../lib/ai/modelConfig.js";
import { withRetry } from "../../../lib/ai/withRetry.js";

function repairMarkdownJSON(text: string): string {
    return text
    .replace(/```(?:json)?|```/g, "")   
    .replace(/\*{1,3}([^*]*)\*{1,3}/g, "$1") 
    .replace(/^#{1,6}\s+/gm, "")        
    .replace(/^\s*[\+\-\*]\s+/gm, "")   
    .replace(/\t/g, " ")                 
    .trim();
}

export async function extractTimetable(imageUrl: string): Promise<TimetableExtractionGeneration> {
    try {
        const mediaType = imageUrl.toLowerCase().includes(".png") ? "image/png" : "image/jpeg";
        
        const { object } = await withRetry(() => generateObject({
            model: models.vision, 
            schema: timetableExtractionSchema,
            maxOutputTokens: 2048, 
            // MOVED HERE: The system prompt is now a top-level `instructions` parameter
            instructions: "You are a strict JSON extraction API. Output ONLY a valid JSON object matching the requested schema. Do NOT output markdown, do NOT output bullet points, and do NOT output any introductory or explanatory text.",
            experimental_repairText: async ({ text }) => repairMarkdownJSON(text), 
            messages: [
                {
                    role: "user",
                    content: [
                        {
                            type: "text",
                            text: "Extract every class entry from this timetable image. For each entry, read the day, start time, end time, unit/course name, location, and instructor if visible. Classify each entry's type as lecture, lab, or seminar based on the unit name and any contextual clues. Mark your confidence honestly."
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