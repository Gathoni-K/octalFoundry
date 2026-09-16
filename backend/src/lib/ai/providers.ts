import { createOpenAI } from "@ai-sdk/openai";
import { createWorkersAI } from "workers-ai-provider";
import { AppError } from "../../middleware/errorHandler.js";

// Ensure Groq variables exist
if (!process.env.GROQ_API_KEY) {
    throw new AppError("Startup failed: GROQ_API_KEY is missing from the environment.", 500, "MISSING_ENV_VAR");
}

if (!process.env.GROQ_BASE_URL) {
    throw new AppError("Startup failed: GROQ_BASE_URL is missing from the environment.", 500, "MISSING_ENV_VAR");
}

// Ensure Cloudflare variables exist (mapping exact spelling from .env)
if (!process.env.CLOUDFARE_ACCOUNT_ID) {
    throw new AppError("Startup failed: CLOUDFARE_ACCOUNT_ID is missing from the environment.", 500, "MISSING_ENV_VAR");
}

if (!process.env.CLOUDFARE_API_TOKEN) {
    throw new AppError("Startup failed: CLOUDFARE_API_TOKEN is missing from the environment.", 500, "MISSING_ENV_VAR");
}

// Groq Provider (using OpenAI SDK compat with Groq base URL)
export const groqProvider = createOpenAI({
    baseURL: process.env.GROQ_BASE_URL,
    apiKey: process.env.GROQ_API_KEY,
});

// Cloudflare Workers AI Provider
export const cloudflareProvider = createWorkersAI({
    accountId: process.env.CLOUDFARE_ACCOUNT_ID,
    apiKey: process.env.CLOUDFARE_API_TOKEN,
});
