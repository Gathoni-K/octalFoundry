import { Response, NextFunction } from "express";
import { z } from "zod";
import { processAIChat } from "../features/ai/chat/aiChat.js";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";
import { ValidationError } from "../middleware/errorHandler.js";

const chatRequestSchema = z.object({
    message: z.string().min(1, "Message cannot be empty"),
    problemStatement: z.string().optional(),
    diagnosis: z.string().optional(),
    history: z.array(z.object({
        role: z.enum(["user", "ai", "assistant"]),
        text: z.string(),
    })).optional(),
}).strict();

export async function aiChatHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const parsed = chatRequestSchema.safeParse(req.body);
    if (!parsed.success) {
        const firstIssue = parsed.error.issues[0];
        next(new ValidationError(`Invalid request body: ${firstIssue.path.join(".")} — ${firstIssue.message}`));
        return;
    }

    console.log("Backend received chat:", parsed.data.message);

    try {
        const reply = await processAIChat({
            ...parsed.data,
            userId: req.user?.id,
        });
        res.status(200).json({ reply });
    } catch (err) {
        next(err);
    }
}

