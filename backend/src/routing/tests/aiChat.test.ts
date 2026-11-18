import { describe, it, expect, vi, beforeEach } from "vitest";
import { aiChatHandler } from "../../controllers/aiChatController.js";
import { processAIChat } from "../../features/ai/chat/aiChat.js";
import { generateText } from "ai";
import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../middleware/authMiddleware.js";

vi.mock("../../lib/ai/modelConfig.js", () => ({
    models: { fastInstruct: {} },
}));

vi.mock("ai", () => ({
    generateText: vi.fn(),
}));

function mockRes() {
    return { status: vi.fn().mockReturnThis(), json: vi.fn().mockReturnThis() } as unknown as Response;
}

describe("aiChat", () => {
    beforeEach(() => {
        vi.mocked(generateText).mockReset();
    });

    it("processAIChat formats prompt with context, diagnosis, history, and message", async () => {
        vi.mocked(generateText).mockResolvedValueOnce({
            text: "Here is a hint: check the sign in line 3.",
        } as any);

        const reply = await processAIChat({
            message: "Why is my step 2 wrong?",
            problemStatement: "Solve 2x + 4 = 10",
            diagnosis: "Added instead of subtracted 4",
            history: [{ role: "user", text: "I tried 2x = 14" }, { role: "ai", text: "Take a closer look." }],
        });

        expect(reply).toBe("Here is a hint: check the sign in line 3.");
        const callArgs = vi.mocked(generateText).mock.calls[0][0];
        expect(callArgs.prompt).toContain("Solve 2x + 4 = 10");
        expect(callArgs.prompt).toContain("Added instead of subtracted 4");
        expect(callArgs.prompt).toContain("I tried 2x = 14");
        expect(callArgs.prompt).toContain("Why is my step 2 wrong?");
    });

    it("aiChatHandler rejects missing or empty message", async () => {
        const req = { body: { message: "" }, user: { id: "user-1" } } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await aiChatHandler(req, res, next);

        expect(next).toHaveBeenCalledWith(expect.objectContaining({ code: "VALIDATION_ERROR" }));
    });

    it("aiChatHandler returns 200 with reply", async () => {
        vi.mocked(generateText).mockResolvedValueOnce({
            text: "Great question! When isolating x, reverse the addition.",
        } as any);

        const req = {
            body: { message: "How do I fix this?", problemStatement: "x + 2 = 5" },
            user: { id: "user-1" },
        } as unknown as AuthenticatedRequest;
        const res = mockRes();
        const next = vi.fn() as NextFunction;

        await aiChatHandler(req, res, next);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith({ reply: "Great question! When isolating x, reverse the addition." });
    });
});

