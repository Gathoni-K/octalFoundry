import { deepseekProvider, cloudflareProvider } from "./providers.js";

export const models = {
    // DeepSeek Models
    fastInstruct: deepseekProvider("deepseek-chat"),
    reasoning: deepseekProvider("deepseek-reasoner"),
    guardrail: deepseekProvider("deepseek-chat"),
    
    // Cloudflare Models
    vision: cloudflareProvider("@cf/meta/llama-3.2-11b-vision-instruct"),
    embeddings: cloudflareProvider.textEmbeddingModel("@cf/baai/bge-base-en-v1.5"),
};
