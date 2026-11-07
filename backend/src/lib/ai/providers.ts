import { createOpenAI } from "@ai-sdk/openai";
import { createWorkersAI } from "workers-ai-provider";
import { AppError } from "../../middleware/errorHandler.js";

// Cloudflare Workers AI credentials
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

// Cloudflare Workers AI Provider (primary)
export const cloudflareProvider = createWorkersAI({
    accountId: cloudflareAccountId,
    apiKey: cloudflareApiToken,
});

// Optional DeepSeek Provider
export const deepseekProvider = process.env.DEEPSEEK_API_KEY
    ? createOpenAI({
          baseURL: process.env.DEEPSEEK_BASE_URL ?? "https://api.deepseek.com",
          apiKey: process.env.DEEPSEEK_API_KEY,
      })
    : null;
