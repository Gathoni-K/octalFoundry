import { describe, it, expect, vi, beforeEach } from "vitest";
import { processMathSubmission } from "../../../features/ai/mathOcr/processMathSubmission.js";
import { extractMathSubmission } from "../../../features/ai/mathOcr/extractMathSubmission.js";
import { supabaseAdmin } from "../../../lib/supabaseAdmin.js";
import { db } from "../../../db/client.js";
import { AppError } from "../../../middlewares/errorHandler.js";

vi.mock("../../../features/ai/mathOcr/extractMathSubmission", () => ({ extractMathSubmission: vi.fn() }));
vi.mock("../../../db/client", () => ({
    db: { insert: vi.fn(), update: vi.fn() }
}));
vi.mock("../../../lib/supabaseAdmin", () => ({
    supabaseAdmin: { storage: { from: vi.fn() } }
}));

function insertChain(rows: any[]) {
    return { values: vi.fn().mockReturnValue({ returning: vi.fn().mockResolvedValue(rows) }) };
}

function updateChain() {
    return { set: vi.fn().mockReturnValue({ where: vi.fn().mockReturnValue({ catch: vi.fn() }) }) };
}

describe("processMathSubmission", () => {
    beforeEach(() => {
        vi.mocked(extractMathSubmission).mockReset();
        vi.mocked(db.insert).mockReset();
        vi.mocked(db.update).mockReset();
        vi.mocked(supabaseAdmin.storage.from).mockReset();
    });

    it("processes successfully, marking high confidence as confirmed", async () => {
        vi.mocked(supabaseAdmin.storage.from).mockReturnValue({
            createSignedUrl: vi.fn().mockResolvedValue({ data: { signedUrl: "http://test.url" }, error: null })
        } as any);

        vi.mocked(extractMathSubmission).mockResolvedValueOnce({
            steps: [
                { stepNumber: 1, content: "x=1", confidence: "high" },
                { stepNumber: 2, content: "x=2", confidence: "low" }
            ]
        });

        vi.mocked(db.insert).mockReturnValueOnce(insertChain([
            { id: "s1", stepNumber: 1, content: "x=1", confidence: "high", confirmed: true },
            { id: "s2", stepNumber: 2, content: "x=2", confidence: "low", confirmed: false }
        ]) as any);

        vi.mocked(db.update).mockReturnValueOnce(updateChain() as any);

        const result = await processMathSubmission("sub-1", "user-1/test.jpg");
        expect(result.length).toBe(2);
        expect(result[0].confirmed).toBe(true);
        expect(result[1].confirmed).toBe(false);
    });

    it("throws STORAGE_ERROR and updates route to unparseable on signed URL failure", async () => {
        vi.mocked(supabaseAdmin.storage.from).mockReturnValue({
            createSignedUrl: vi.fn().mockResolvedValue({ data: null, error: new Error("storage err") })
        } as any);

        const updateMock = updateChain();
        vi.mocked(db.update).mockReturnValueOnce(updateMock as any);

        await expect(processMathSubmission("sub-1", "user-1/test.jpg")).rejects.toMatchObject({
            code: "STORAGE_ERROR"
        });
        expect(updateMock.set).toHaveBeenCalledWith({ route: "unparseable" });
    });

    it("logs, sets unparseable, and rethrows AIProviderError on extraction failure", async () => {
        vi.mocked(supabaseAdmin.storage.from).mockReturnValue({
            createSignedUrl: vi.fn().mockResolvedValue({ data: { signedUrl: "http://test.url" }, error: null })
        } as any);

        vi.mocked(extractMathSubmission).mockRejectedValueOnce(new AppError("fail", 502, "AI_PROVIDER_ERROR"));

        const updateMock = updateChain();
        vi.mocked(db.update).mockReturnValueOnce(updateMock as any);

        await expect(processMathSubmission("sub-1", "user-1/test.jpg")).rejects.toMatchObject({
            code: "AI_PROVIDER_ERROR"
        });
        expect(updateMock.set).toHaveBeenCalledWith({ route: "unparseable" });
    });

    it("catches DB insert failure, sets unparseable, rethrows as MATH_PROCESSING_ERROR", async () => {
        vi.mocked(supabaseAdmin.storage.from).mockReturnValue({
            createSignedUrl: vi.fn().mockResolvedValue({ data: { signedUrl: "http://test.url" }, error: null })
        } as any);

        vi.mocked(extractMathSubmission).mockResolvedValueOnce({ steps: [] });

        vi.mocked(db.insert).mockReturnValueOnce({
            values: vi.fn().mockReturnValue({ returning: vi.fn().mockRejectedValue(new Error("db down")) })
        } as any);

        const updateMock = updateChain();
        vi.mocked(db.update).mockReturnValueOnce(updateMock as any);

        await expect(processMathSubmission("sub-1", "user-1/test.jpg")).rejects.toMatchObject({
            code: "MATH_PROCESSING_ERROR"
        });
        expect(updateMock.set).toHaveBeenCalledWith({ route: "unparseable" });
    });
});
