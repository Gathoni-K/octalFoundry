import { generateObject, NoObjectGeneratedError } from "ai";
import { timetableExtractionSchema, type TimetableExtractionGeneration } from "./timetableExtractionSchema.js";
import { AIProviderError } from "../../../middleware/errorHandler.js";
import { models } from "../../../lib/ai/modelConfig.js";
import { withRetry } from "../../../lib/ai/withRetry.js";

function repairMarkdownJSON(text: string): string {
    try {
        // 1. Extract the JSON array from any surrounding text
        const startIndex = text.indexOf('[');
        const endIndex = text.lastIndexOf(']');
        if (startIndex === -1 || endIndex === -1) return text;

        let rawJsonString = text.slice(startIndex, endIndex + 1);

        // 2. Strip markdown formatting inside the JSON string
        rawJsonString = rawJsonString
            .replace(/\*{1,3}([^*]*)\*{1,3}/g, "$1")
            .replace(/^#{1,6}\s+/gm, "")
            .replace(/\t/g, " ")
            .trim();

        // 3. Parse the messy array
        const messyArray = JSON.parse(rawJsonString);

        // 4. Translate the messy array into your strict Zod schema format
        const translatedEntries = messyArray.map((item: any) => {
            // Split "07:00-08:00" into start and end times
            let startTime = "00:00";
            let endTime = "00:00";
            if (item["Start Time"] && item["Start Time"].includes("-")) {
                const parts = item["Start Time"].split("-");
                startTime = parts[0].trim();
                endTime = parts[1] ? parts[1].trim() : startTime;
            } else if (item["Time"] && item["Time"].includes("-")) {
                const parts = item["Time"].split("-");
                startTime = parts[0].trim();
                endTime = parts[1] ? parts[1].trim() : startTime;
            }

            // Map confidence number to your enum string
            let certainty = "medium";
            if (item.Confidence === 3 || item.Confidence === "High") certainty = "high";
            if (item.Confidence === 1 || item.Confidence === "Low") certainty = "low";

            // Combine Unit Code and Course Name if they exist
            const unitName = [item["Unit Code"], item["Course Name"]]
                .filter(Boolean)
                .join(" ");

            return {
                dayOfWeek: (item.Day || "monday").toLowerCase(), // Force lowercase
                startTime: startTime,
                endTime: endTime,
                unitName: unitName || "Unknown Unit",
                location: item.Location || null,
                instructor: item.Instructor === "null" ? null : item.Instructor || null,
                moduleType: "other", 
                certainty: certainty,
            };
        });

        // 5. Wrap the translated array in the object your schema expects
        const finalObject = { entries: translatedEntries };
        return JSON.stringify(finalObject);

    } catch (e) {
        console.error("Repair function failed to parse/translate:", e);
        return text; // If translation fails, return original text so the SDK throws the proper error
    }
}

export async function extractTimetable(imageUrl: string): Promise<TimetableExtractionGeneration> {
    try {
        const mediaType = imageUrl.toLowerCase().includes(".png") ? "image/png" : "image/jpeg";

        const { object } = await withRetry(() => generateObject({
            model: models.vision,
            schema: timetableExtractionSchema,
            maxOutputTokens: 4096, 
            
            instructions: "You are a strict JSON extraction API. Output ONLY a valid JSON array. Read the timetable table row by row. Be precise with the times and days. If you cannot read a specific cell, use null. Do NOT guess or repeat the same time for different classes.",
            
            messages: [
                {
                    role: "user",
                    content: [
                        {
                            type: "text",
                            text: "Extract every real class entry from this timetable image. Read the grid carefully. Extract the exact start and end times for each class. Do not assume all classes have the same time."
                        },
                        { type: "file", data: imageUrl, mediaType },
                    ],
                },
            ],

            experimental_repairText: async ({ text }) => repairMarkdownJSON(text),
        }));

        return object;
    } catch (err) {
        console.error("Timetable AI extraction provider error:", err);
        if (NoObjectGeneratedError.isInstance(err)) {
            console.log("RAW MODEL OUTPUT:", err.text); 
            throw new AIProviderError("AI could not extract a valid timetable structure from the image");
        }
        throw new AIProviderError("Timetable extraction failed");
    }
}