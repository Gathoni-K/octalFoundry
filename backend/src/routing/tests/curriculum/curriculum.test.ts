import { describe, it, expect, vi, beforeEach } from "vitest";
import { mapUnitsToIndustry } from "../../../features/ai/curriculumMapping/mapUnitsToIndustry.js";
import {
    getCurrentUnitsHandler,
    getIndustryRecommendationsHandler,
} from "../../../controllers/curriculumController.js";
import { getActiveRoadmapHandler } from "../../../controllers/roadmapController.js";
import { generateObject } from "ai";
import { db } from "../../../db/client.js";
import type { Response, NextFunction } from "express";
import type { AuthenticatedRequest } from "../../../middleware/authMiddleware.js";

vi.mock("../../../lib/ai/modelConfig.js", () => ({
    models: { fastInstruct: {} },
    MODEL_IDS: {
        fastInstruct: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
        reasoning: "@cf/deepseek-ai/deepseek-r1-distill-qwen-32b",
        guardrail: "@cf/meta/llama-3.3-70b-instruct-fp8-fast",
        vision: "@cf/meta/llama-3.2-11b-vision-instruct",
        embeddings: "@cf/baai/bge-base-en-v1.5",
    },
}));

vi.mock("ai", () => ({
    generateObject: vi.fn(),
    NoObjectGeneratedError: class extends Error {},
}));

vi.mock("../../../db/client.js", () => ({
    db: {
        select: vi.fn(),
        insert: vi.fn().mockReturnValue({
            values: vi.fn().mockReturnValue({
                onConflictDoUpdate: vi.fn().mockResolvedValue(undefined),
            }),
        }),
    },
}));

function mockRes() {
    return {
        status: vi.fn().mockReturnThis(),
        json: vi.fn().mockReturnThis(),
    } as unknown as Response;
}

describe("Curriculum & Industry Roadmap Feature", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    describe("mapUnitsToIndustry", () => {
        it("returns empty applications array if units list is empty", async () => {
            const result = await mapUnitsToIndustry([]);
            expect(result).toEqual({ applications: [] });
            expect(generateObject).not.toHaveBeenCalled();
        });

        it("calls AI SDK with formatted unit list and returns generated applications", async () => {
            const mockApplications = [
                {
                    title: "Machine Learning & AI",
                    category: "Artificial Intelligence",
                    pitch: "Matrix math and probabilistic reasoning form the bedrock of LLMs and neural nets.",
                    connectedUnits: ["Probability & Statistics", "Linear Algebra"],
                    industryRoles: ["ML Engineer", "Data Scientist"],
                },
                {
                    title: "Quantitative Finance",
                    category: "FinTech",
                    pitch: "Calculus and probability power algorithmic pricing and risk management.",
                    connectedUnits: ["Probability & Statistics"],
                    industryRoles: ["Quantitative Analyst", "Risk Strategist"],
                },
            ];

            vi.mocked(generateObject).mockResolvedValueOnce({
                object: { applications: mockApplications },
            } as any);

            const result = await mapUnitsToIndustry(["Probability & Statistics", "Linear Algebra"]);

            expect(result.applications).toHaveLength(2);
            expect(result.applications[0].title).toBe("Machine Learning & AI");
            expect(generateObject).toHaveBeenCalled();
            const prompt = vi.mocked(generateObject).mock.calls[0][0].prompt;
            expect(prompt).toContain("Probability & Statistics");
            expect(prompt).toContain("Linear Algebra");
        });
    });

    describe("getCurrentUnitsHandler", () => {
        it("returns units from the user's latest timetable", async () => {
            // First call: select latest timetable
            // Second call: select linked units
            vi.mocked(db.select)
                .mockReturnValueOnce({
                    from: vi.fn().mockReturnValue({
                        where: vi.fn().mockReturnValue({
                            orderBy: vi.fn().mockReturnValue({
                                limit: vi.fn().mockResolvedValueOnce([
                                    { id: "tt-1", academicTerm: "Fall 2026", status: "active", createdAt: new Date() },
                                ]),
                            }),
                        }),
                    }),
                } as any)
                .mockReturnValueOnce({
                    from: vi.fn().mockReturnValue({
                        leftJoin: vi.fn().mockReturnValue({
                            where: vi.fn().mockReturnValue({
                                groupBy: vi.fn().mockResolvedValueOnce([
                                    { id: "u-1", name: "Linear Algebra", code: "MATH201", color: null, academicTerm: "Fall 2026" },
                                    { id: "u-2", name: "Data Structures", code: "CS102", color: null, academicTerm: "Fall 2026" },
                                ]),
                            }),
                        }),
                    }),
                } as any);

            const req = { user: { id: "user-1" } } as unknown as AuthenticatedRequest;
            const res = mockRes();
            const next = vi.fn() as NextFunction;

            await getCurrentUnitsHandler(req, res, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                timetableId: "tt-1",
                academicTerm: "Fall 2026",
                units: [
                    { id: "u-1", name: "Linear Algebra", code: "MATH201", color: null, academicTerm: "Fall 2026" },
                    { id: "u-2", name: "Data Structures", code: "CS102", color: null, academicTerm: "Fall 2026" },
                ],
            });
        });

        it("returns empty array when user has no timetables or units", async () => {
            vi.mocked(db.select)
                .mockReturnValueOnce({
                    from: vi.fn().mockReturnValue({
                        where: vi.fn().mockReturnValue({
                            orderBy: vi.fn().mockReturnValue({
                                limit: vi.fn().mockResolvedValueOnce([]),
                            }),
                        }),
                    }),
                } as any)
                .mockReturnValueOnce({
                    from: vi.fn().mockReturnValue({
                        where: vi.fn().mockResolvedValueOnce([]),
                    }),
                } as any);

            const req = { user: { id: "user-1" } } as unknown as AuthenticatedRequest;
            const res = mockRes();
            const next = vi.fn() as NextFunction;

            await getCurrentUnitsHandler(req, res, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                timetableId: null,
                academicTerm: null,
                units: [],
            });
        });
    });

    describe("getIndustryRecommendationsHandler", () => {
        it("accepts units from request body and maps to industry", async () => {
            // 1st db.select: cache lookup -> miss
            vi.mocked(db.select).mockReturnValueOnce({
                from: vi.fn().mockReturnValue({
                    where: vi.fn().mockResolvedValueOnce([]),
                }),
            } as any);

            vi.mocked(generateObject).mockResolvedValueOnce({
                object: {
                    applications: [
                        {
                            title: "Data Engineering",
                            category: "Data Systems",
                            pitch: "Build pipelines.",
                            connectedUnits: ["Databases"],
                            industryRoles: ["Data Engineer"],
                        },
                    ],
                },
            } as any);

            const req = {
                user: { id: "user-1" },
                body: { units: ["Databases", "Distributed Systems"] },
            } as unknown as AuthenticatedRequest;
            const res = mockRes();
            const next = vi.fn() as NextFunction;

            await getIndustryRecommendationsHandler(req, res, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith({
                applications: [
                    {
                        title: "Data Engineering",
                        category: "Data Systems",
                        pitch: "Build pipelines.",
                        connectedUnits: ["Databases"],
                        industryRoles: ["Data Engineer"],
                    },
                ],
            });
        });

        it("returns cached recommendations when cache hit occurs and does not call AI", async () => {
            const cachedData = {
                applications: [
                    {
                        title: "Cached Cloud Track",
                        category: "Cloud",
                        pitch: "Cached pitch.",
                        connectedUnits: ["Networks"],
                        industryRoles: ["Cloud Architect"],
                    },
                ],
            };

            // Cache hit
            vi.mocked(db.select).mockReturnValueOnce({
                from: vi.fn().mockReturnValue({
                    where: vi.fn().mockResolvedValueOnce([{ recommendations: cachedData }]),
                }),
            } as any);

            const req = {
                user: { id: "user-1" },
                body: { units: ["Networks"] },
            } as unknown as AuthenticatedRequest;
            const res = mockRes();
            const next = vi.fn() as NextFunction;

            await getIndustryRecommendationsHandler(req, res, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(cachedData);
            expect(generateObject).not.toHaveBeenCalled();
        });

        it("bypasses cache when forceRefresh is true", async () => {
            vi.mocked(generateObject).mockResolvedValueOnce({
                object: {
                    applications: [
                        {
                            title: "Refreshed AI",
                            category: "AI",
                            pitch: "Fresh AI pitch.",
                            connectedUnits: ["Deep Learning"],
                            industryRoles: ["AI Engineer"],
                        },
                    ],
                },
            } as any);

            const req = {
                user: { id: "user-1" },
                body: { units: ["Deep Learning"], forceRefresh: true },
            } as unknown as AuthenticatedRequest;
            const res = mockRes();
            const next = vi.fn() as NextFunction;

            await getIndustryRecommendationsHandler(req, res, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(generateObject).toHaveBeenCalled();
            expect(res.json).toHaveBeenCalledWith({
                applications: [
                    {
                        title: "Refreshed AI",
                        category: "AI",
                        pitch: "Fresh AI pitch.",
                        connectedUnits: ["Deep Learning"],
                        industryRoles: ["AI Engineer"],
                    },
                ],
            });
        });
    });

    describe("getActiveRoadmapHandler Multi-Roadmap Tenancy", () => {
        it("defaults to returning active academic roadmap when multiple active roadmaps exist", async () => {
            const activeRoadmaps = [
                { id: "r-ind", topic: "NLP & Large Language Models", type: "industry", status: "active" },
                { id: "r-acad", topic: "Calculus II", type: "academic", status: "active" },
            ];

            vi.mocked(db.select).mockReturnValueOnce({
                from: vi.fn().mockReturnValue({
                    where: vi.fn().mockResolvedValueOnce(activeRoadmaps),
                }),
            } as any);

            const req = {
                user: { id: "user-1" },
                query: {},
            } as unknown as AuthenticatedRequest;
            const res = mockRes();
            const next = vi.fn() as NextFunction;

            await getActiveRoadmapHandler(req, res, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(activeRoadmaps[1]); // r-acad
        });

        it("returns industry roadmap when ?type=industry is queried", async () => {
            const activeIndustryRoadmap = [
                { id: "r-ind", topic: "Machine Learning Engineer", type: "industry", status: "active" },
            ];

            vi.mocked(db.select).mockReturnValueOnce({
                from: vi.fn().mockReturnValue({
                    where: vi.fn().mockResolvedValueOnce(activeIndustryRoadmap),
                }),
            } as any);

            const req = {
                user: { id: "user-1" },
                query: { type: "industry" },
            } as unknown as AuthenticatedRequest;
            const res = mockRes();
            const next = vi.fn() as NextFunction;

            await getActiveRoadmapHandler(req, res, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(activeIndustryRoadmap[0]);
        });

        it("returns all active roadmaps when ?all=true is queried", async () => {
            const bothRoadmaps = [
                { id: "r-acad", topic: "Calculus", type: "academic", status: "active" },
                { id: "r-ind", topic: "Machine Learning", type: "industry", status: "active" },
            ];

            vi.mocked(db.select).mockReturnValueOnce({
                from: vi.fn().mockReturnValue({
                    where: vi.fn().mockResolvedValueOnce(bothRoadmaps),
                }),
            } as any);

            const req = {
                user: { id: "user-1" },
                query: { all: "true" },
            } as unknown as AuthenticatedRequest;
            const res = mockRes();
            const next = vi.fn() as NextFunction;

            await getActiveRoadmapHandler(req, res, next);

            expect(res.status).toHaveBeenCalledWith(200);
            expect(res.json).toHaveBeenCalledWith(bothRoadmaps);
        });
    });
});

