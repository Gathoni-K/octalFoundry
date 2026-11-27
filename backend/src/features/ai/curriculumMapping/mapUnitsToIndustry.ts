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

STRICT RULES:
1. You MUST base the industry applications STRICTLY on the provided units above.
2. Do NOT generate generic software engineering roles, web development, or unrelated tracks (such as Robotics or Compiler Engineering) unless the provided units are explicitly about them.
3. If the student's units include "Probability" or "Statistics", you MUST generate careers like "Quantitative Analyst", "Actuarial Scientist", "Data Scientist", or "Risk & Decision Engineer".
4. For each application, \`connectedUnits\` MUST only reference the exact unit names provided above, formatted as "Unit Name → Practical Application" (e.g. "Probability → Risk Modeling", "Statistics → A/B Testing").

Generate 4 to 6 distinct, high-impact industry applications.
For each application:
- title: Specific real-world technical application or domain derived strictly from the provided units
- category: Broader industry sector (e.g. 'FinTech & Quantitative Engineering', 'Data Science & Statistical Modeling')
- pitch: 2-3 sentences explaining the precise mechanism of how their provided coursework directly powers production systems in this domain.
- connectedUnits: List of the exact provided units formatted as "Unit Name → Practical Application".
- industryRoles: 2 to 4 representative job titles in this space.`,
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

