import { generateObject, NoObjectGeneratedError } from "ai";
import { timetableExtractionSchema, type TimetableExtractionGeneration } from "./timetableExtractionSchema.js";
import { AIProviderError } from "../../../middleware/errorHandler.js";
import { models } from "../../../lib/ai/modelConfig.js";
import { withRetry } from "../../../lib/ai/withRetry.js";

function normalizeTime(value: unknown): string {
    if (typeof value !== "string") return "00:00";

    const match = value.trim().match(/^(\d{1,2})(?::?(\d{2}))?(?:\s*[-–]\s*(\d{1,2})(?::?(\d{2}))?)?(?:\s*(?:HRS?|hours?))?$/i);
    if (!match) return "00:00";

    const hour = Number(match[1]);
    const minute = Number(match[2] ?? "00");
    if (hour > 23 || minute > 59) return "00:00";
    return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function extractTimeRange(item: Record<string, unknown>): { startTime: string; endTime: string } {
    if (item.startTime !== undefined || item.endTime !== undefined) {
        return {
            startTime: normalizeTime(item.startTime),
            endTime: normalizeTime(item.endTime),
        };
    }

    const range = item.startTime ?? item["Start Time"] ?? item.Time ?? item["Time Slot"];
    if (typeof range !== "string") return { startTime: "00:00", endTime: "00:00" };

    const parts = range.split(/[-–]/);
    const startTime = normalizeTime(parts[0]);
    const endTime = normalizeTime(parts[1]);
    return { startTime, endTime };
}

function repairMarkdownJSON(text: string): string {
    try {
        // Extract the JSON object or array from any surrounding text.
        const objectStartIndex = text.indexOf('{');
        const arrayStartIndex = text.indexOf('[');
        const startIndex = objectStartIndex === -1
            ? arrayStartIndex
            : arrayStartIndex === -1
                ? objectStartIndex
                : Math.min(objectStartIndex, arrayStartIndex);
        const endIndex = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']'));
        if (startIndex === -1 || endIndex < startIndex) return text;

        let rawJsonString = text.slice(startIndex, endIndex + 1);

        // 2. Strip markdown formatting inside the JSON string
        rawJsonString = rawJsonString
            .replace(/\*{1,3}([^*]*)\*{1,3}/g, "$1")
            .replace(/^#{1,6}\s+/gm, "")
            .replace(/\t/g, " ")
            .trim();

        // 3. Parse the messy array
        const parsed = JSON.parse(rawJsonString);
        const messyArray = Array.isArray(parsed) ? parsed : parsed.entries;
        if (!Array.isArray(messyArray)) return text;

        // 4. Translate the messy array into your strict Zod schema format
        const translatedEntries = messyArray.map((item: Record<string, unknown>) => {
            const { startTime, endTime } = extractTimeRange(item);

            // Map confidence number to your enum string
            let certainty = "medium";
            if (item.Confidence === 3 || item.Confidence === "High") certainty = "high";
            if (item.Confidence === 1 || item.Confidence === "Low") certainty = "low";

            const unitName = [item.unitName, item["Unit Code"], item["Course Name"], item["Unit Name"]]
                .filter(Boolean)
                .join(" ");

            return {
                dayOfWeek: String(item.dayOfWeek ?? item.Day ?? "monday").toLowerCase(),
                startTime: startTime,
                endTime: endTime,
                unitName: unitName || "Unknown Unit",
                location: item.location ?? item.Location ?? item["Room Code"] ?? null,
                instructor: item.Instructor === "null" ? null : item.Instructor || null,
                moduleType: item.moduleType ?? "other",
                certainty: item.certainty ?? certainty,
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
        const { object } = await withRetry(() => generateObject({
            model: models.vision,
            schema: timetableExtractionSchema,
            maxOutputTokens: 4096, 
            
            instructions: "You are a strict JSON extraction API. Output ONLY a valid JSON object with an `entries` array. Read the timetable table row by row. Be precise with the times and days. If you cannot read a specific cell, use null. Do NOT guess or repeat the same time for different classes.",
            
            messages: [
                {
                    role: "user",
                    content: [
                        {
                            type: "text",
                            text: "Extract every real class entry from this timetable image. Read the grid carefully. Return an object with an `entries` array. Extract the exact start and end times for each class. Do not assume all classes have the same time."
                        },
                        { type: "image", image: imageUrl },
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
