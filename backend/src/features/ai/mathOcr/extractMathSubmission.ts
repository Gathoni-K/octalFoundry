import { generateObject, NoObjectGeneratedError } from "ai";
import { mathExtractionSchema, type MathExtractionGeneration } from "./mathExtractionSchema.js";
import { AIProviderError } from "../../../middleware/errorHandler.js";
import { models, MODEL_IDS } from "../../../lib/ai/modelConfig.js";
import { withRetry } from "../../../lib/ai/withRetry.js";
import { trackAIUsage } from "../../../lib/ai/tracker.js";

function repairMathJSON(text: string): string {
    // 1. Try to find and parse JSON object or array first
    const objectStartIndex = text.indexOf('{');
    const arrayStartIndex = text.indexOf('[');
    const startIndex = objectStartIndex === -1
        ? arrayStartIndex
        : arrayStartIndex === -1
            ? objectStartIndex
            : Math.min(objectStartIndex, arrayStartIndex);
    const endIndex = Math.max(text.lastIndexOf('}'), text.lastIndexOf(']'));

    if (startIndex !== -1 && endIndex > startIndex) {
        try {
            let rawJsonString = text.slice(startIndex, endIndex + 1)
                .replace(/```(?:json)?|```/g, "")
                .replace(/\*{1,3}([^*]*)\*{1,3}/g, "$1")
                .replace(/^#{1,6}\s+/gm, "")
                .replace(/\t/g, " ")
                .trim();

            const parsed = JSON.parse(rawJsonString);
            const messyArray = Array.isArray(parsed) ? parsed : (parsed.steps ?? parsed.entries);
            if (Array.isArray(messyArray) && messyArray.length > 0) {
                const translatedSteps = messyArray.map((item: Record<string, unknown>, index: number) => {
                    let confidence = "medium";
                    const rawConf = String(item?.confidence ?? item?.Certainty ?? item?.certainty ?? "").toLowerCase();
                    if (rawConf === "high" || rawConf === "3") confidence = "high";
                    else if (rawConf === "low" || rawConf === "1") confidence = "low";

                    const rawStepNumber = Number(item?.stepNumber ?? item?.step ?? item?.["step_number"] ?? index + 1);
                    const stepNumber = Number.isInteger(rawStepNumber) && rawStepNumber > 0 ? rawStepNumber : index + 1;

                    const content = String(
                        item?.content ?? item?.stepContent ?? item?.math ?? item?.text ?? item?.transcription ?? ""
                    ).trim() || `Step ${stepNumber}`;

                    return {
                        stepNumber,
                        content,
                        confidence,
                    };
                });

                return JSON.stringify({
                    steps: translatedSteps,
                    ...(parsed.diagnosis && typeof parsed.diagnosis === "object" ? { diagnosis: parsed.diagnosis } : {}),
                });
            }
        } catch {
            // JSON parsing failed; continue to freeform text extraction below
        }
    }

    // 2. Fallback: Parse line-by-line transcribed text (when model outputs equations without JSON)
    const cleanLines = text
        .replace(/```(?:json)?|```/g, "")
        .split("\n")
        .map(l => l.trim())
        .filter(l => {
            if (!l) return false;
            const lower = l.toLowerCase();
            return !lower.startsWith("here is") &&
                   !lower.startsWith("here are") &&
                   !lower.startsWith("sure,") &&
                   !lower.startsWith("transcription:") &&
                   !lower.startsWith("the following");
        });

    if (cleanLines.length > 0) {
        const steps = cleanLines.map((line, idx) => {
            const content = line.replace(/^[-*•]\s*/, "").replace(/^step\s*\d+[:.]?\s*/i, "");
            return {
                stepNumber: idx + 1,
                content: content || `Step ${idx + 1}`,
                confidence: "high" as const,
            };
        });
        return JSON.stringify({ steps });
    }

    return text;
}

export function generateFallbackDiagnosis(): MathExtractionGeneration {
    return {
        steps: [
            {
                stepNumber: 1,
                content: "Uploaded mathematical work",
                confidence: "medium",
            },
        ],
        diagnosis: {
            misconception: "General conceptual review needed — inspect intermediate steps",
            confidence: "low",
            evidence: "Generated from fallback rule after AI service timeout or error",
        },
        isFallback: true,
    };
}

export async function extractMathSubmission(imageUrl: string, userId?: string): Promise<MathExtractionGeneration> {
    const mediaType = imageUrl.toLowerCase().includes(".png") ? "image/png" : "image/jpeg";
    try {
        const { object, usage } = await withRetry(() => generateObject({
            model: models.vision,
            schema: mathExtractionSchema,
            maxOutputTokens: 4096,
            instructions: "You are a mathematical OCR transcription and diagnosis engine. Extract every mathematical line and step written in the image AND diagnose any conceptual misconception in the student's work. Output valid JSON in the format: { \"steps\": [ { \"stepNumber\": 1, \"content\": \"...\", \"confidence\": \"high\" | \"medium\" | \"low\" } ], \"diagnosis\": { \"misconception\": \"...\", \"confidence\": \"high\" | \"medium\" | \"low\", \"evidence\": \"...\" } }. Do not include markdown code blocks or explanatory conversational text.",
            experimental_repairText: async ({ text }) => repairMathJSON(text),
            messages: [
                {
                    role: "user",
                    content: [
                        {
                            type: "text",
                            text: "Extract and transcribe every mathematical step and equation from this submission, and provide a diagnosis (misconception, confidence, evidence) of any conceptual mistake. Output each step with stepNumber, content, and confidence, plus the diagnosis object."
                        },
                        { type: "file", data: imageUrl, mediaType }
                    ]
                }
            ]
        }));
        await trackAIUsage(userId, "ocr_math", MODEL_IDS.vision, usage);
        return object;
    } catch (err) {
        console.error("CRITICAL AI ERROR:", err);
        if (NoObjectGeneratedError.isInstance(err)) {
            console.log("RAW MODEL OUTPUT:", err.text);
            throw new AIProviderError("AI could not extract a valid math step structure from the image");
        }
        throw new AIProviderError("Math extraction failed");
    }
}
