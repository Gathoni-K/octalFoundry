import { createOpenAI } from "@ai-sdk/openai";
import { createWorkersAI } from "workers-ai-provider";
import { AppError } from "../../middleware/errorHandler.js";

if (!process.env.DEEPSEEK_API_KEY) {
    throw new AppError("Startup failed: DEEPSEEK_API_KEY is missing from the environment.", 500, "MISSING_ENV_VAR");
}

const cloudflareAccountId = process.env.CLOUDFLARE_ACCOUNT_ID ?? process.env.CLOUDFARE_ACCOUNT_ID;
const cloudflareApiToken = process.env.CLOUDFLARE_API_TOKEN ?? process.env.CLOUDFARE_API_TOKEN;

if (!cloudflareAccountId) {
    throw new AppError("Startup failed: CLOUDFLARE_ACCOUNT_ID is missing from the environment.", 500, "MISSING_ENV_VAR");
}

if (!cloudflareApiToken) {
    throw new AppError("Startup failed: CLOUDFLARE_API_TOKEN is missing from the environment.", 500, "MISSING_ENV_VAR");
}

if (cloudflareAccountId === cloudflareApiToken) {
    throw new AppError("Startup failed: CLOUDFLARE_API_TOKEN must be a Cloudflare API token, not the account ID.", 500, "INVALID_ENV_VAR");
}

// DeepSeek exposes an OpenAI-compatible API.
export const deepseekProvider = createOpenAI({
    baseURL: process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com",
    apiKey: process.env.DEEPSEEK_API_KEY,
});

// Cloudflare Workers AI Provider
export const cloudflareProvider = createWorkersAI({
    accountId: cloudflareAccountId,
    apiKey: cloudflareApiToken,
});
