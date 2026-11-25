import { cloudflareProvider } from "./providers.js";

export const MODEL_IDS = {
    fastInstruct: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
    reasoning: "@cf/deepseek-ai/deepseek-r1-distill-qwen-32b",
    // Downgraded from 70B to 3B for fast, cheap tone guardrail checks
    guardrail: "@cf/meta/llama-3.2-3b-instruct",
    vision: "@cf/meta/llama-3.2-11b-vision-instruct",
    embeddings: "@cf/baai/bge-base-en-v1.5",
} as const;

export const models = {
    // Instruction & Code Review Model (Llama 3.3 70B: Fast, strong coding & university-level STEM)
    fastInstruct: cloudflareProvider(MODEL_IDS.fastInstruct),

    // Reasoning & Math Diagnosis Model (DeepSeek R1 Distill Qwen 32B on Cloudflare)
    reasoning: cloudflareProvider(MODEL_IDS.reasoning),

    // Tone Guardrail Model
    guardrail: cloudflareProvider(MODEL_IDS.guardrail),

    // Vision OCR & Embeddings
    vision: cloudflareProvider(MODEL_IDS.vision),
    embeddings: cloudflareProvider.textEmbeddingModel(MODEL_IDS.embeddings),
};
