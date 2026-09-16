import { groqProvider, cloudflareProvider } from "./providers.js";

export const models = {
    // Groq Models
    fastInstruct: groqProvider("qwen/qwen3.8-27b"),
    reasoning: groqProvider("openai/gpt-oss-120b"),
    guardrail: groqProvider("meta-llama/llama-prompt-guard-2-86m"),
    
    // Cloudflare Models
    vision: cloudflareProvider("@cf/meta/llama-3.2-11b-vision-instruct"),
    embeddings: cloudflareProvider.textEmbeddingModel("@cf/baai/bge-base-en-v1.5"),
};
