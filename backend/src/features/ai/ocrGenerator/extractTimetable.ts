import { generateObject, NoObjectGeneratedError } from "ai";
import { timetableExtractionSchema, type TimetableExtractionGeneration } from "./timetableExtractionSchema.js";
import { AIProviderError } from "../../../middleware/errorHandler.js";
import { models, MODEL_IDS } from "../../../lib/ai/modelConfig.js";
import { withRetry } from "../../../lib/ai/withRetry.js";
import { trackAIUsage } from "../../../lib/ai/tracker.js";

function normalizeTime(value: unknown): string {
    if (typeof value !== "string" && typeof value !== "number") return "00:00";
    const str = String(value).trim();

    // Match patterns like "0700", "7:00", "07:00", "700", "0700 HRS", "7pm", "10:00am", etc.
    const match = str.match(/(\d{1,2}):?(\d{2})?\s*(am|pm|hrs?)?/i);
    if (!match) return "00:00";

    let hour = Number(match[1]);
    const minute = Number(match[2] ?? "00");
    const modifier = match[3]?.toLowerCase();

    if (modifier === "pm" && hour < 12) hour += 12;
    if (modifier === "am" && hour === 12) hour = 0;

    if (hour > 23 || minute > 59) return "00:00";
    return `${String(hour).padStart(2, "0")}:${String(minute).padStart(2, "0")}`;
}

function extractTimeRange(item: Record<string, unknown>): { startTime: string; endTime: string } {
    const rawStart = item.startTime ?? item.start_time ?? item["Start Time"];
    const rawEnd = item.endTime ?? item.end_time ?? item["End Time"];

    // If separate start and end are provided and neither contains a hyphen range
    if (
        typeof rawStart === "string" &&
        !rawStart.includes("-") &&
        !rawStart.includes("–") &&
        typeof rawEnd === "string" &&
        !rawEnd.includes("-") &&
        !rawEnd.includes("–")
    ) {
        return {
            startTime: normalizeTime(rawStart),
            endTime: normalizeTime(rawEnd),
        };
    }

    // Otherwise look for range fields
    const rangeVal =
        rawStart ??
        rawEnd ??
        item.timeSlot ??
        item.timeslot ??
        item["Time Slot"] ??
        item["time_slot"] ??
        item.time ??
        item.Time ??
        item["TIME SLOT"];

    if (typeof rangeVal === "string" || typeof rangeVal === "number") {
        const parts = String(rangeVal).split(/[-–to]+/i);
        if (parts.length >= 2) {
            return {
                startTime: normalizeTime(parts[0]),
                endTime: normalizeTime(parts[1]),
            };
        }
        return {
            startTime: normalizeTime(parts[0]),
            endTime: "00:00",
        };
    }

    return { startTime: "00:00", endTime: "00:00" };
}

function parseDay(dayVal: unknown): "monday" | "tuesday" | "wednesday" | "thursday" | "friday" | "saturday" | "sunday" {
    if (!dayVal) return "monday";
    const str = String(dayVal).toLowerCase().trim();
    if (str.includes("mon")) return "monday";
    if (str.includes("tue")) return "tuesday";
    if (str.includes("wed")) return "wednesday";
    if (str.includes("thu")) return "thursday";
    if (str.includes("fri")) return "friday";
    if (str.includes("sat")) return "saturday";
    if (str.includes("sun")) return "sunday";
    return "monday";
}

function parseModuleType(item: Record<string, unknown>): "lecture" | "lab" | "seminar" | "other" {
    const raw = String(
        item.moduleType ??
        item.module_type ??
        item.roomType ??
        item.room_type ??
        item["Room Type"] ??
        item.type ??
        ""
    ).toLowerCase();

    if (raw.includes("lab")) return "lab";
    if (raw.includes("seminar") || raw.includes("tutorial")) return "seminar";
    if (raw.includes("lecture") || raw.includes("virtual") || raw.includes("class")) return "lecture";
    return "other";
}

function repairMarkdownJSON(text: string): string {
    try {
        const objectStartIndex = text.indexOf('{');
        const arrayStartIndex = text.indexOf('[');
        const startIndex =
            objectStartIndex === -1
                ? arrayStartIndex
                : arrayStartIndex === -1
                    ? objectStartIndex
                    : Math.min(objectStartIndex, arrayStartIndex);
        const endIndex = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']'));
        if (startIndex === -1 || endIndex < startIndex) return text;

        let rawJsonString = text
            .slice(startIndex, endIndex + 1)
            .replace(/```(?:json)?|```/g, "")
            .replace(/\*{1,3}([^*]*)\*{1,3}/g, "$1")
            .replace(/^#{1,6}\s+/gm, "")
            .replace(/\t/g, " ")
            .trim();

        const parsed = JSON.parse(rawJsonString);
        const messyArray = Array.isArray(parsed)
            ? parsed
            : (parsed.entries ?? parsed.classes ?? parsed.timetable);

        if (!Array.isArray(messyArray)) return text;

        const translatedEntries = messyArray.map((item: Record<string, unknown>) => {
            const { startTime, endTime } = extractTimeRange(item);

            let certainty: "low" | "medium" | "high" = "high";
            const rawConf = String(item.certainty ?? item.Confidence ?? item.confidence ?? "").toLowerCase();
            if (rawConf === "low" || rawConf === "1") {
                certainty = "low";
            } else if (rawConf === "medium" || rawConf === "2") {
                certainty = "medium";
            }

            const code = item.unitCode ?? item.unit_code ?? item["Unit Code"] ?? item.courseCode ?? item["Course Code"];
            const name = item.unitName ?? item.unit_name ?? item["Unit Name"] ?? item.courseName ?? item["Course Name"];
            const unitName = [code, name].filter(Boolean).join(" - ") || String(item.unit ?? item.subject ?? "Unknown Unit");

            const room = item.roomCode ?? item.room_code ?? item["Room Code"] ?? item.room ?? item["Room"];
            const roomType = item.roomType ?? item.room_type ?? item["Room Type"];
            const location = [room, roomType ? `(${roomType})` : null].filter(Boolean).join(" ") || (item.location ? String(item.location) : null);

            const instructor = item.instructor ?? item.Instructor ?? item.lecturer ?? item.Lecturer ?? null;

            return {
                dayOfWeek: parseDay(item.dayOfWeek ?? item.day ?? item.Day ?? item["Day"]),
                startTime,
                endTime,
                unitName,
                location: location || null,
                instructor: instructor === "null" || !instructor ? null : String(instructor),
                moduleType: parseModuleType(item),
                certainty,
            };
        });

        return JSON.stringify({ entries: translatedEntries });
    } catch (e) {
        console.error("Repair function failed to parse/translate timetable JSON:", e);
        return text;
    }
}

export async function extractTimetable(imageUrl: string, userId?: string): Promise<TimetableExtractionGeneration> {
    const mediaType = imageUrl.toLowerCase().includes(".png") ? "image/png" : "image/jpeg";

    try {
        const { object, usage } = await withRetry(() => generateObject({
            model: models.vision,
            schema: timetableExtractionSchema,
            maxOutputTokens: 4096,
            instructions: "You are a strict JSON extraction API. Output ONLY a valid JSON object with an `entries` array. Read the timetable table row by row. Be precise with the times (convert 0700 to 07:00, 1000 HRS to 10:00). Extract dayOfWeek (e.g. monday), startTime (HH:MM), endTime (HH:MM), unitName, location, and moduleType. Do NOT guess.",
            messages: [
                {
                    role: "user",
                    content: [
                        {
                            type: "text",
                            text: "Extract all class entries from this timetable image. Return an object with an `entries` array containing dayOfWeek, startTime (HH:MM), endTime (HH:MM), unitName, location, moduleType, and certainty."
                        },
                        {
                            type: "file",
                            data: imageUrl,
                            mediaType,
                        },
                    ],
                },
            ],
            experimental_repairText: async ({ text }) => repairMarkdownJSON(text),
        }));

        await trackAIUsage(userId, "ocr_timetable", MODEL_IDS.vision, usage);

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
