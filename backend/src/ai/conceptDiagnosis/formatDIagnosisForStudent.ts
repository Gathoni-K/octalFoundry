import type { DiagnosisGeneration } from "./diagnosisSchema.js";

export interface FormattedDiagnosis {
    message: string;
    confidence: string;
}

export function formatDiagnosisForStudent(diagnosis: DiagnosisGeneration): FormattedDiagnosis {
    const { misconception, confidence } = diagnosis;

    if (confidence === "high") {
        return { message: misconception, confidence };
    }

    if (confidence === "medium") {
        return { message: `This might be what's going on: ${misconception}`, confidence };
    }

    // low confidence, most tentative framing
    return {
        message: `I'm not fully certain, but this could be related to: ${misconception}. Let's dig into this together.`,
        confidence,
    };
}