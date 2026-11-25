import { generateText } from "ai";
import { models, MODEL_IDS } from "../../../lib/ai/modelConfig.js";
import { withRetry } from "../../../lib/ai/withRetry.js";
import { trackAIUsage } from "../../../lib/ai/tracker.js";
import { AIProviderError } from "../../../middleware/errorHandler.js";

export interface AIChatMessage {
    role: "user" | "ai" | "assistant";
    text: string;
}

export interface AIChatInput {
    message: string;
    problemStatement?: string;
    diagnosis?: string;
    history?: AIChatMessage[];
    userId?: string;
}

export async function processAIChat(input: AIChatInput): Promise<string> {
    const systemPrompt = `You are OttoAI, a friendly, insightful, and encouraging AI tutor at Octal Foundry.
Your goal is to guide students to understand their mistakes and learn core concepts.
You speak warmly and use the Greek letter epsilon (ε) as your signature verbal tic at the end of key sentences or thoughts (e.g. "Let's review this step together ε", "Great work on that integral ε").
- When answering questions about steps or diagnoses, explain clearly and pedagogically.
- Provide hints, conceptual breakdowns, or step-by-step guidance rather than just handing out answers.
- Keep responses concise, supportive, and actionable.`;

    let userPrompt = "";
    if (input.problemStatement) {
        userPrompt += `Problem Context: ${input.problemStatement}\n\n`;
    }
    if (input.diagnosis) {
        userPrompt += `Initial Diagnosis / Review: ${input.diagnosis}\n\n`;
    }
    if (input.history && input.history.length > 0) {
        userPrompt += `Conversation History:\n` + input.history.map((m) => `${m.role === "user" ? "Student" : "OttoAI"}: ${m.text}`).join("\n") + "\n\n";
    }
    userPrompt += `Student's Question: ${input.message}`;

    try {
        const { text, usage } = await withRetry(() => generateText({
            model: models.fastInstruct,
            system: systemPrompt,
            prompt: userPrompt,
        }));
        await trackAIUsage(input.userId, "chat", MODEL_IDS.fastInstruct, usage);
        return text;
    } catch (err) {
        console.error("AI Chat generation error:", err);
        throw new AIProviderError("Failed to generate AI chat response");
    }
}

