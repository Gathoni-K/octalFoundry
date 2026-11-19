import { generateObject, NoObjectGeneratedError } from "ai";
import { z } from "zod";
import { AIProviderError } from "../../../middleware/errorHandler.js";
import { models } from "../../../lib/ai/modelConfig.js";
import { withRetry } from "../../../lib/ai/withRetry.js";

export const industryApplicationSchema = z.object({
    title: z.string().describe("Name of the real-world industry application, career track, or specialization (e.g. 'Machine Learning & AI', 'Quantitative Finance')"),
    category: z.string().describe("Broader industry field (e.g. 'Artificial Intelligence', 'FinTech', 'Data Systems & Cloud', 'Cybersecurity', 'Autonomous Systems')"),
    pitch: z.string().describe("Compelling 1-2 sentence explanation of why this field is exciting and how the student's current subjects power it"),
    connectedUnits: z.array(z.string()).describe("Which of the student's academic units directly feed into this industry application"),
    industryRoles: z.array(z.string()).describe("Key job titles in this space (e.g. ['ML Engineer', 'Research Scientist', 'AI Product Developer'])"),
});

export const industryMappingResultSchema = z.object({
    applications: z.array(industryApplicationSchema).min(1).max(6).describe("4 to 6 compelling industry applications derived from the student's current units"),
});

export type IndustryApplication = z.infer<typeof industryApplicationSchema>;
export type IndustryMappingResult = z.infer<typeof industryMappingResultSchema>;

export async function mapUnitsToIndustry(units: string[]): Promise<IndustryMappingResult> {
    const cleanedUnits = units.map((u) => u.trim()).filter(Boolean);
    if (cleanedUnits.length === 0) {
        return { applications: [] };
    }

    try {
        const { object } = await withRetry(() => generateObject({
            model: models.fastInstruct,
            schema: industryMappingResultSchema,
            maxOutputTokens: 4096,
            prompt: `You are an elite academic curriculum strategist and technology industry mentor.
A university student is currently taking the following academic units this semester:
${cleanedUnits.map((u, i) => `${i + 1}. ${u}`).join("\n")}

Analyze how these academic units combine and translate into real-world industry applications, modern engineering domains, and high-impact career tracks (such as Machine Learning & AI, Quantitative Finance, Cloud Data Engineering, Embedded Systems & Robotics, Cybersecurity).
Generate 4 to 6 distinct, high-impact industry applications.
For each application:
- title: clear, recognizable industry domain or career path
- category: broad tech or business sector
- pitch: 1-2 inspiring sentences explaining how their classroom theory directly powers production technology
- connectedUnits: specify exactly which of the student's enrolled units provide the foundational knowledge for this domain
- industryRoles: 2 to 4 representative production job roles in this sector.`,
        }));

        return object;
    } catch (err) {
        console.error("Industry mapping provider error:", err);
        if (NoObjectGeneratedError.isInstance(err)) {
            throw new AIProviderError("AI returned an invalid industry mapping structure");
        }
        throw new AIProviderError("Failed to map academic units to industry applications");
    }
}

