import { generateObject, NoObjectGeneratedError } from "ai";
import { z } from "zod";
import { AIProviderError } from "../../../middleware/errorHandler.js";
import { models, MODEL_IDS } from "../../../lib/ai/modelConfig.js";
import { withRetry } from "../../../lib/ai/withRetry.js";
import { trackAIUsage } from "../../../lib/ai/tracker.js";

export const industryApplicationSchema = z.object({
    title: z.string().describe("Specific real-world technical application or production engineering domain (e.g. 'Autonomous Robotics & SLAM', 'High-Frequency Quantitative Systems', 'Generative AI & LLM Systems') rather than a generic job title"),
    category: z.string().describe("Broader industry engineering sector (e.g. 'Robotics & Computer Vision', 'FinTech & Quantitative Engineering', 'Distributed Systems & Cloud Infrastructure', 'Applied Cryptography')"),
    pitch: z.string().describe("Compelling 2-3 sentence explanation acting as an explicit technical bridge: describe the exact mechanism and theoretical principles from the student's coursework that power this production engineering field"),
    connectedUnits: z.array(z.string()).describe("List of enrolled units with the exact theoretical-to-practical link, formatted as 'Unit Name → Practical Application' (e.g. 'Numerical Analysis → Gradient Descent & Root Finding', 'Linear Algebra → Matrix Transformations & Embeddings')"),
    industryRoles: z.array(z.string()).describe("2 to 4 key production job titles in this space (e.g. ['Machine Learning Systems Engineer', 'Quantitative Developer', 'Computer Vision Engineer'])"),
});

export const industryMappingResultSchema = z.object({
    applications: z.array(industryApplicationSchema).min(1).max(6).describe("4 to 6 compelling industry applications derived from the student's current units"),
});

export type IndustryApplication = z.infer<typeof industryApplicationSchema>;
export type IndustryMappingResult = z.infer<typeof industryMappingResultSchema>;

export async function mapUnitsToIndustry(units: string[], userId?: string): Promise<IndustryMappingResult> {
    const cleanedUnits = units.map((u) => u.trim()).filter(Boolean);
    if (cleanedUnits.length === 0) {
        return { applications: [] };
    }

    try {
        const { object, usage } = await withRetry(() => generateObject({
            model: models.fastInstruct,
            schema: industryMappingResultSchema,
            maxOutputTokens: 4096,
            prompt: `You are an elite academic curriculum strategist and principal engineer mentor.
A university student is currently taking the following academic units this semester:
${cleanedUnits.map((u, i) => `${i + 1}. ${u}`).join("\n")}

Your mission is to build a direct technical bridge from their classroom mathematics and university theory to cutting-edge, high-impact industry applications and engineering specializations.
Avoid generic or vague career tracks (do NOT output broad, generic titles like "Software Engineer", "Cloud Data Engineer", or "Web Developer"). Instead, identify specific, advanced engineering domains that directly harness the mathematics, algorithms, and theory from these specific units (e.g., "Artificial Intelligence & Neural Architectures", "High-Frequency Quantitative Trading Engines", "Physics Simulations & 3D Graphics Engines", "Compiler Engineering & Runtime Optimization", "Autonomous Robotics & SLAM", "Cryptographic Protocols & Zero-Knowledge Systems").

Generate 4 to 6 distinct, high-impact industry applications.
For each application:
- title: Specific real-world technical application or domain (e.g. 'Computer Vision & Autonomous Systems', 'Quantitative Trading & Risk Engines')
- category: Broader industry engineering sector (e.g. 'Robotics & Computer Vision', 'FinTech & Quantitative Engineering', 'Systems & Cloud Infrastructure')
- pitch: 2-3 inspiring sentences explaining the precise mechanism of how their theoretical coursework directly powers production systems in this domain. Be concrete about the math and algorithms (e.g. "Your Numerical Analysis gives you the exact matrix factorization algorithms needed for graphics rendering, while Linear Algebra powers 3D affine transformations.")
- connectedUnits: Specify the relevant enrolled units and their practical connection, formatted as "Unit Name → Practical Application" (e.g. "Numerical Analysis → Gradient Descent & Root Finding", "Linear Algebra → Matrix Math & Latent Embeddings", "Probability & Statistics → Stochastic Modeling & Bayesian Inference")
- industryRoles: 2 to 4 representative production engineering job titles in this space.`,
        }));

        await trackAIUsage(userId, "industry_mapping", MODEL_IDS.fastInstruct, usage);

        return object;
    } catch (err) {
        console.error("Industry mapping provider error:", err);
        if (NoObjectGeneratedError.isInstance(err)) {
            throw new AIProviderError("AI returned an invalid industry mapping structure");
        }
        throw new AIProviderError("Failed to map academic units to industry applications");
    }
}

