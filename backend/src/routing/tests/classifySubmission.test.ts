import { describe, it, expect, vi, beforeEach } from "vitest";
import { classifySubmission } from "../classifySubmission.js";
import { executeCode } from "../executeCode.js";
import { verifyMathAnswer } from "../verifyAnswer.js";
import { AppError } from "../../middlewares/errorHandler.js";

vi.mock("../executeCode", () => ({ executeCode: vi.fn() }));
vi.mock("../verifyAnswer", () => ({ verifyMathAnswer: vi.fn() }));

describe("classifySubmission", () => {
    beforeEach(() => {
        vi.mocked(executeCode).mockReset();
        vi.mocked(verifyMathAnswer).mockReset();
    });

    it("routes code with syntax_error outcome to syntax_error", async () => {
        vi.mocked(executeCode).mockResolvedValueOnce({ outcome: "syntax_error" });

        const route = await classifySubmission({
        submissionType: "code",
        content: "bad code",
        expectedAnswer: "42",
        language: "python",
        });

        expect(route).toBe("syntax_error");
    });

    it("routes code with runtime_error outcome to needs_diagnosis", async () => {
        vi.mocked(executeCode).mockResolvedValueOnce({ outcome: "runtime_error" });

        const route = await classifySubmission({
        submissionType: "code",
        content: "1/0",
        expectedAnswer: "42",
        language: "python",
        });

        expect(route).toBe("needs_diagnosis");
    });

    it("routes code with matching output to correct", async () => {
        vi.mocked(executeCode).mockResolvedValueOnce({ outcome: "valid", stdout: "42" });

        const route = await classifySubmission({
        submissionType: "code",
        content: "print(42)",
        expectedAnswer: "42",
        language: "python",
        });

        expect(route).toBe("correct");
    });

    it("routes code with non-matching output to needs_diagnosis", async () => {
        vi.mocked(executeCode).mockResolvedValueOnce({ outcome: "valid", stdout: "41" });

        const route = await classifySubmission({
        submissionType: "code",
        content: "print(41)",
        expectedAnswer: "42",
        language: "python",
        });

        expect(route).toBe("needs_diagnosis");
    });

    it("routes correct math answers to correct", async () => {
        vi.mocked(verifyMathAnswer).mockReturnValueOnce({ correct: true });

        const route = await classifySubmission({
        submissionType: "math",
        content: "4",
        expectedAnswer: "4",
        });

        expect(route).toBe("correct");
    });

    it("routes incorrect but parseable math answers to needs_diagnosis", async () => {
        vi.mocked(verifyMathAnswer).mockReturnValueOnce({ correct: false });

        const route = await classifySubmission({
        submissionType: "math",
        content: "3",
        expectedAnswer: "4",
        });

        expect(route).toBe("needs_diagnosis");
    });

    it("routes unparseable math answers to unparseable, not needs_diagnosis", async () => {
        vi.mocked(verifyMathAnswer).mockImplementationOnce(() => {
        throw new AppError("bad input", 400, "UNPARSEABLE_ANSWER");
        });

        const route = await classifySubmission({
        submissionType: "math",
        content: "garbage",
        expectedAnswer: "4",
        });

        expect(route).toBe("unparseable");
    });

    it("re-throws non-UNPARSEABLE_ANSWER errors from the math path instead of swallowing them", async () => {
        vi.mocked(verifyMathAnswer).mockImplementationOnce(() => {
        throw new AppError("something else broke", 500, "SOME_OTHER_ERROR");
        });

        await expect(
        classifySubmission({ submissionType: "math", content: "4", expectedAnswer: "4" })
        ).rejects.toMatchObject({ code: "SOME_OTHER_ERROR" });
    });
});