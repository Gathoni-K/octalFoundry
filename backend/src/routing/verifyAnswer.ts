import { evaluate, parse } from "mathjs";
import type { MathNode } from "mathjs";
import { AppError } from "../middlewares/errorHandler.js";

export interface AnswerVerificationResult {
    correct: boolean;
    reason?: string;
}

const NUMERIC_TOLERANCE = 1e-9;
const ALLOWED_CHARS_REGEX = /^[0-9a-zA-Z\s+\-*/^().,]+$/;
const TRIALS = 5;
const RANDOM_RANGE = 10;

function isPurelyNumeric(value: string): boolean {
    try {
        const result = evaluate(value);
        return typeof result === "number";
    } catch {
        return false;
    }
    }

    function extractVariables(node: MathNode): Set<string> {
    const vars = new Set<string>();
    const filtered = node.filter((n: MathNode) => n.type === "SymbolNode");
    for (const n of filtered) {
        vars.add((n as any).name);
    }
    return vars;
    }

    function assertParseable(value: string): void {
    if (!ALLOWED_CHARS_REGEX.test(value)) {
        throw new AppError(
        `Could not evaluate submitted math answer: contains unsupported characters`,
        400,
        "UNPARSEABLE_ANSWER"
        );
    }
    }

    function verifyBySubstitution(studentExpr: string, expectedExpr: string): boolean {
    const studentNode = parse(studentExpr);
    const expectedNode = parse(expectedExpr);

    const variables = new Set([...extractVariables(studentNode), ...extractVariables(expectedNode)]);

    for (let trial = 0; trial < TRIALS; trial++) {
        const scope: Record<string, number> = {};
        for (const v of variables) {
        scope[v] = Math.random() * RANDOM_RANGE - RANDOM_RANGE / 2;
        }

        const studentValue = studentNode.evaluate(scope);
        const expectedValue = expectedNode.evaluate(scope);

        if (
        typeof studentValue !== "number" ||
        typeof expectedValue !== "number" ||
        Math.abs(studentValue - expectedValue) > NUMERIC_TOLERANCE
        ) {
        return false;
        }
    }

    return true;
}

export function verifyMathAnswer(studentAnswer: string, expectedAnswer: string): AnswerVerificationResult {
    const student = studentAnswer.trim();
    const expected = expectedAnswer.trim();

    if (student.length === 0) {
        return { correct: false, reason: "Empty answer" };
    }

    assertParseable(student);
    assertParseable(expected);

    try {
        if (isPurelyNumeric(student) && isPurelyNumeric(expected)) {
        const studentValue = evaluate(student) as number;
        const expectedValue = evaluate(expected) as number;
        return { correct: Math.abs(studentValue - expectedValue) < NUMERIC_TOLERANCE };
        }

        return { correct: verifyBySubstitution(student, expected) };
    } catch (err) {
        if (err instanceof AppError) throw err;
        throw new AppError(
        `Could not evaluate submitted math answer: ${err instanceof Error ? err.message : "unknown parse error"}`,
        400,
        "UNPARSEABLE_ANSWER"
        );
    }
}