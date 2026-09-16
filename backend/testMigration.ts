import { config } from "dotenv";
config();
import { generateText, generateObject, embed } from "ai";
import { models } from "./src/lib/ai/modelConfig.js";
import { withRetry } from "./src/lib/ai/withRetry.js";
import { probingQuestionSchema } from "./src/features/ai/syncProbe/probeSchema.js";
import * as fs from "fs";
import * as path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function testGroqText() {
    console.log("--- Testing Groq Text Model (Math Prompt) ---");
    const { text } = await withRetry(() => generateText({
        model: models.fastInstruct,
        prompt: "What is 15 * 7? Answer in one sentence.",
    }));
    console.log("Response:", text);
}

async function testGroqStructured() {
    console.log("\n--- Testing Groq Structured Model (Probing Question) ---");
    const { object } = await withRetry(() => generateObject({
        model: models.fastInstruct,
        schema: probingQuestionSchema,
        prompt: `Generate a short concept check-in question for a student.
            
Milestone Title: Loops
Milestone Description: Learn about for and while loops.

The question should be a brief, single question designed to verify their understanding of this specific concept without being overly complex.`,
    }));
    console.log("Structured Object:", JSON.stringify(object, null, 2));
}

async function testCloudflareVision() {
    console.log("\n--- Testing Cloudflare Vision Model ---");
    
    // Create a 1x1 white pixel base64 image if no test image is easily accessible
    const base64Image = "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mP8/x8AAwMCAO+ip1sAAAAASUVORK5CYII=";
    const imageUrl = `data:image/png;base64,${base64Image}`;

    const { text } = await withRetry(() => generateText({
        model: models.vision,
        messages: [
            {
                role: "user",
                content: [
                    { type: "text", text: "Describe this image in one word." },
                    { type: "image", image: imageUrl }
                ]
            }
        ]
    }));
    console.log("Vision Response:", text);
}

async function testCloudflareEmbeddings() {
    console.log("\n--- Testing Cloudflare Embeddings Model ---");
    const { embedding } = await withRetry(() => embed({
        model: models.embeddings,
        value: "This is a test string for embeddings.",
    }));
    console.log("Embedding generated. Dimensions count:", embedding.length);
}

async function main() {
    try {
        await testGroqText();
        await testGroqStructured();
        
        // Skipping Cloudflare tests for now because the token failed earlier, 
        // but we include them so the user has the test script.
        try {
            await testCloudflareVision();
        } catch (e: any) {
            console.error("Vision model failed (expected if token is invalid):", e.message);
        }
        
        try {
            await testCloudflareEmbeddings();
        } catch (e: any) {
            console.error("Embeddings model failed (expected if token is invalid):", e.message);
        }
    } catch (err) {
        console.error("Test script failed:", err);
    }
}

main();
