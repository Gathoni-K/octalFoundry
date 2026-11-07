import { AppError, RateLimitError } from "../middleware/errorHandler.js";
import { generateObject } from "ai";
import { z } from "zod";

export type SupportedLanguage =
    | "javascript"
    | "typescript"
    | "python"
    | "java"
    | "php"
    | "c"
    | "cpp"
    | "csharp";

export type ExecutionOutcome = "valid" | "syntax_error" | "runtime_error";

export interface CodeExecutionResult {
    outcome: ExecutionOutcome;
    errorMessage?: string;
    stdout?: string;
}

const PISTON_LANGUAGE_MAP: Record<SupportedLanguage, { language: string; version: string }> = {
    javascript: { language: "javascript", version: "18.15.0" },
    typescript: { language: "typescript", version: "5.0.3" },
    python: { language: "python", version: "3.10.0" },
    java: { language: "java", version: "15.0.2" },
    php: { language: "php", version: "8.2.3" },
    c: { language: "c", version: "10.2.0" },
    cpp: { language: "c++", version: "10.2.0" },
    csharp: { language: "csharp", version: "6.12.0" },
};

const DEFAULT_PISTON_URL = "https://emkc.org/api/v2/piston/execute";
const REQUEST_TIMEOUT_MS = 8000;

const simulatedExecutionSchema = z.object({
    outcome: z.enum(["valid", "syntax_error", "runtime_error"]),
    errorMessage: z.string().optional(),
    stdout: z.string().optional(),
});

export async function simulateCodeExecution(
    content: string,
    language: SupportedLanguage
): Promise<CodeExecutionResult> {
    const { models } = await import("../lib/ai/modelConfig.js");
    const { object } = await generateObject({
        model: models.fastInstruct,
        schema: simulatedExecutionSchema,
        instructions: `You are a code execution engine and compiler simulator for ${language}.
Analyze the provided code carefully:
1. Check for syntax or compile errors. If invalid syntax, return outcome: "syntax_error" with a helpful compiler/parser error message.
2. If syntax is valid, trace execution. If it throws an unhandled exception or runtime crash, return outcome: "runtime_error" with the exception message.
3. If it executes cleanly to completion, return outcome: "valid" and the exact stdout string printed. Do not hallucinate extra prints.`,
        prompt: `Language: ${language}\n\nCode:\n\`\`\`${language}\n${content}\n\`\`\``,
    });

    return {
        outcome: object.outcome,
        errorMessage: object.errorMessage,
        stdout: (object.stdout ?? "").trim(),
    };
}

export async function executeCode(
    content: string,
    language: SupportedLanguage
): Promise<CodeExecutionResult> {
    const runtime = PISTON_LANGUAGE_MAP[language];
    if (!runtime) {
        throw new AppError(`Unsupported language: ${language}`, 400, "UNSUPPORTED_LANGUAGE");
    }

    const pistonUrl = process.env.PISTON_URL || DEFAULT_PISTON_URL;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

    try {
        const response = await fetch(pistonUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            signal: controller.signal,
            body: JSON.stringify({
                language: runtime.language,
                version: runtime.version,
                files: [{ content }],
            }),
        });

        if (response.status === 429) {
            throw new RateLimitError("Code execution service rate limit exceeded");
        }

        if (!response.ok) {
            const body = await response.json().catch(() => ({}));
            if (typeof body.message === "string" && body.message.toLowerCase().includes("whitelist")) {
                console.warn("Public Piston API is whitelist-only. Using AI code evaluation engine fallback...");
                return await simulateCodeExecution(content, language);
            }

            throw new AppError(
                body.message ?? "Code execution service returned an error",
                502,
                "CODE_EXECUTION_ERROR"
            );
        }

        const result = await response.json();

        const compileFailed = result.compile && result.compile.code !== 0;
        if (compileFailed) {
            return {
                outcome: "syntax_error",
                errorMessage: result.compile.stderr || result.compile.output,
            };
        }

        const runFailed = result.run && result.run.code !== 0;
        if (runFailed) {
            const stderr: string = result.run.stderr ?? "";
            const looksLikeParseError = /SyntaxError|ParseError|IndentationError|Parse error/i.test(stderr);

            return {
                outcome: looksLikeParseError ? "syntax_error" : "runtime_error",
                errorMessage: stderr,
            };
        }

        return {
            outcome: "valid",
            stdout: (result.run?.stdout ?? "").trim(),
        };
    } catch (err: any) {
        if (err instanceof AppError) throw err;
        if (err instanceof Error && err.name === "AbortError") {
            throw new AppError("Code execution timed out", 502, "CODE_EXECUTION_TIMEOUT");
        }
        if (err?.code === "ECONNREFUSED" && pistonUrl !== DEFAULT_PISTON_URL) {
            console.warn(`Connection to local Piston at ${pistonUrl} failed. Falling back to AI execution...`);
            return await simulateCodeExecution(content, language);
        }
        throw new AppError("Failed to reach code execution service", 502, "CODE_EXECUTION_ERROR");
    } finally {
        clearTimeout(timeout);
    }
}
