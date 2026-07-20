import { describe, it, expect } from "vitest";
import { verifyMathAnswer } from "../verifyAnswer.js";

describe("verifyMathAnswer", () => {
    it("matches identical numeric answers", () => {
        expect(verifyMathAnswer("4", "4").correct).toBe(true);
    });

    it("matches numerically equal answers in different forms", () => {
        expect(verifyMathAnswer("0.5", "1/2").correct).toBe(true);
    });

    it("rejects numerically different answers", () => {
        expect(verifyMathAnswer("3", "4").correct).toBe(false);
    });

    it("matches symbolic expressions with reordered terms", () => {
        expect(verifyMathAnswer("x^2+2x", "2x+x^2").correct).toBe(true);
    });

    it("rejects symbolically different expressions", () => {
        expect(verifyMathAnswer("x^2+2x", "x^2+3x").correct).toBe(false);
    });

    it("returns correct:false with a reason for an empty answer, without throwing", () => {
        const result = verifyMathAnswer("", "4");
        expect(result.correct).toBe(false);
        expect(result.reason).toBe("Empty answer");
    });

    it("throws UNPARSEABLE_ANSWER for genuinely unparseable input", () => {
        expect(() => verifyMathAnswer("asdkfj#$%", "4")).toThrowError(
        expect.objectContaining({ code: "UNPARSEABLE_ANSWER" })
        );
    });
});