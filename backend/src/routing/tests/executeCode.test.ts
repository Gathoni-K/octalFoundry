import { describe, it, expect, vi, beforeEach } from "vitest";
import { executeCode } from "../executeCode.js";

const mockFetch = vi.fn();
global.fetch = mockFetch as any;

function jsonResponse(body: any, status = 200) {
    return {
        ok: status >= 200 && status < 300,
        status,
        json: async () => body,
    };
}

describe("executeCode", () => {
    beforeEach(() => {
        mockFetch.mockReset();
    });

    it("throws UNSUPPORTED_LANGUAGE without calling Piston", async () => {
        await expect(executeCode("code", "cobol" as any)).rejects.toMatchObject({
        code: "UNSUPPORTED_LANGUAGE",
        });
        expect(mockFetch).not.toHaveBeenCalled();
    });

    it("returns syntax_error when compiled language fails to compile", async () => {
        mockFetch.mockResolvedValueOnce(
        jsonResponse({
            compile: { code: 1, stderr: "expected ';' before '}'", output: "" },
        })
        );

        const result = await executeCode("int main() { return 0 }", "c");
        expect(result.outcome).toBe("syntax_error");
        expect(result.errorMessage).toContain("expected");
    });

    it("returns valid with stdout when compiled language compiles and runs cleanly", async () => {
        mockFetch.mockResolvedValueOnce(
        jsonResponse({
            compile: { code: 0 },
            run: { code: 0, stdout: "42\n" },
        })
        );

        const result = await executeCode("int main() { printf(\"42\"); }", "c");
        expect(result.outcome).toBe("valid");
        expect(result.stdout).toBe("42");
    });

    it("returns runtime_error when compiled language compiles fine but crashes at runtime", async () => {
        mockFetch.mockResolvedValueOnce(
        jsonResponse({
            compile: { code: 0 },
            run: { code: 139, stderr: "Segmentation fault" },
        })
        );

        const result = await executeCode("int main() { int *p = 0; *p = 1; }", "c");
        expect(result.outcome).toBe("runtime_error");
    });

    it("returns syntax_error for interpreted language when stderr matches parse-error heuristic", async () => {
        mockFetch.mockResolvedValueOnce(
        jsonResponse({
            run: { code: 1, stderr: "IndentationError: unexpected indent" },
        })
        );

        const result = await executeCode("def f():\nprint('hi')", "python");
        expect(result.outcome).toBe("syntax_error");
    });

    it("returns runtime_error for interpreted language when stderr does not match parse-error heuristic", async () => {
        mockFetch.mockResolvedValueOnce(
        jsonResponse({
            run: { code: 1, stderr: "ZeroDivisionError: division by zero" },
        })
        );

        const result = await executeCode("print(1/0)", "python");
        expect(result.outcome).toBe("runtime_error");
    });

    it("returns valid with stdout for interpreted language that runs cleanly", async () => {
        mockFetch.mockResolvedValueOnce(
        jsonResponse({ run: { code: 0, stdout: "hello\n" } })
        );

        const result = await executeCode("print('hello')", "python");
        expect(result.outcome).toBe("valid");
        expect(result.stdout).toBe("hello");
    });

    it("throws RateLimitError on HTTP 429", async () => {
        mockFetch.mockResolvedValueOnce(jsonResponse({ message: "rate limited" }, 429));

        await expect(executeCode("print(1)", "python")).rejects.toMatchObject({
        code: "RATE_LIMIT",
        });
    });

    it("throws CODE_EXECUTION_ERROR on other non-OK statuses", async () => {
        mockFetch.mockResolvedValueOnce(jsonResponse({ message: "server error" }, 500));

        await expect(executeCode("print(1)", "python")).rejects.toMatchObject({
        code: "CODE_EXECUTION_ERROR",
        });
    });

    it("throws CODE_EXECUTION_TIMEOUT when the request times out", async () => {
        mockFetch.mockImplementationOnce(
        () =>
            new Promise((_, reject) => {
            const err = new Error("aborted");
            err.name = "AbortError";
            reject(err);
            })
        );

        await expect(executeCode("print(1)", "python")).rejects.toMatchObject({
        code: "CODE_EXECUTION_TIMEOUT",
        });
    });

    it("throws CODE_EXECUTION_ERROR on a generic network failure", async () => {
        mockFetch.mockRejectedValueOnce(new Error("network down"));

        await expect(executeCode("print(1)", "python")).rejects.toMatchObject({
        code: "CODE_EXECUTION_ERROR",
        });
    });
    });