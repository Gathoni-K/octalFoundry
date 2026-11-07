import { cloudflareProvider } from "./providers.js";

export const models = {
    // Instruction & Code Review Model (Llama 3.3 70B: Fast, strong coding & university-level STEM)
    fastInstruct: cloudflareProvider("@cf/meta/llama-3.3-70b-instruct-fp8-fast"),

    // Reasoning & Math Diagnosis Model (DeepSeek R1 Distill Qwen 32B on Cloudflare)
    reasoning: cloudflareProvider("@cf/deepseek-ai/deepseek-r1-distill-qwen-32b"),

    // Tone Guardrail Model
    guardrail: cloudflareProvider("@cf/meta/llama-3.3-70b-instruct-fp8-fast"),

    // Vision OCR & Embeddings
    vision: cloudflareProvider("@cf/meta/llama-3.2-11b-vision-instruct"),
    embeddings: cloudflareProvider.textEmbeddingModel("@cf/baai/bge-base-en-v1.5"),
};
