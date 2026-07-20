import { executeCode, SupportedLanguage } from "./executeCode.js";
import { verifyMathAnswer } from "./verifyAnswer.js";
import { AppError } from "../middlewares/errorHandler.js";
import type { routeEnum } from "../db/schema/index.js";

type Route = (typeof routeEnum.enumValues)[number];

interface ClassifyCodeInput {
    submissionType: "code";
    content: string;
    expectedAnswer: string;
    language: SupportedLanguage;
}

interface ClassifyMathInput {
    submissionType: "math";
    content: string;
    expectedAnswer: string;
}

export type ClassifyInput = ClassifyCodeInput | ClassifyMathInput;

export async function classifySubmission(input: ClassifyInput): Promise<Route> {
    if (input.submissionType === "code") {
        const result = await executeCode(input.content, input.language);

        if (result.outcome === "syntax_error") {
        return "syntax_error";
        }
        if (result.outcome === "runtime_error") {
        return "needs_diagnosis";
        }

        // outcome === "valid" — compare actual output against expected
        const actual = (result.stdout ?? "").trim();
        const expected = input.expectedAnswer.trim();
        return actual === expected ? "correct" : "needs_diagnosis";
    }

    // math
    try {
        const result = verifyMathAnswer(input.content, input.expectedAnswer);
        return result.correct ? "correct" : "needs_diagnosis";
    } catch (err) {
        if (err instanceof AppError && err.code === "UNPARSEABLE_ANSWER") {
        return "unparseable";
        }
        throw err;
    }
}