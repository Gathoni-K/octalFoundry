import { describe, it, expect, vi, beforeEach } from "vitest";
import { submitProbeResponse } from "../../../features/ai/syncProbe/submitProbeResponse.js";
import { evaluateProbeResponse } from "../../../features/ai/syncProbe/evaluateProbeResponse.js";
import { checkRemarkTone } from "../../../features/ai/hintGeneration/toneGuardrail.js";
import { db } from "../../../db/client.js";

vi.mock("../../../features/ai/syncProbe/evaluateProbeResponse.js", () => ({
    evaluateProbeResponse: vi.fn(),
}));

vi.mock("../../../features/ai/hintGeneration/toneGuardrail.js", () => ({
    checkRemarkTone: vi.fn(),
}));

vi.mock("../../../db/client.js", () => ({
    db: {
        select: vi.fn().mockReturnThis(),
        from: vi.fn().mockReturnThis(),
        where: vi.fn(),
        update: vi.fn().mockReturnThis(),
        set: vi.fn().mockReturnThis(),
        returning: vi.fn(),
    },
}));

describe("submitProbeResponse", () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it("evaluates, runs guardrail, updates row and returns", async () => {
        vi.mocked((db as any).where).mockResolvedValueOnce([{ id: "p1", userId: "u1", response: null, question: "Q" }]);
        vi.mocked((db as any).where).mockResolvedValueOnce([]); // mock the update response step
        
        vi.mocked(evaluateProbeResponse).mockResolvedValueOnce({ assessment: "solid", remark: "Great" });
        vi.mocked(checkRemarkTone).mockResolvedValueOnce({ passed: true, reason: "" });
        
        vi.mocked((db as any).where).mockReturnValueOnce({
            returning: vi.fn().mockResolvedValueOnce([{ id: "p1", assessment: "solid" }])
        } as any);

        const result = await submitProbeResponse("p1", "u1", "resp");
        expect(result).toEqual({ id: "p1", assessment: "solid" });
    });

    it("throws NotFoundError if probe not found", async () => {
        vi.mocked((db as any).where).mockResolvedValueOnce([]);
        await expect(submitProbeResponse("p1", "u1", "resp")).rejects.toMatchObject({ code: "NOT_FOUND" });
    });

    it("throws ForbiddenError if different user", async () => {
        vi.mocked((db as any).where).mockResolvedValueOnce([{ id: "p1", userId: "u2" }]);
        await expect(submitProbeResponse("p1", "u1", "resp")).rejects.toMatchObject({ code: "FORBIDDEN" });
    });

    it("throws ConflictError if already answered", async () => {
        vi.mocked((db as any).where).mockResolvedValueOnce([{ id: "p1", userId: "u1", response: "old" }]);
        await expect(submitProbeResponse("p1", "u1", "resp")).rejects.toMatchObject({ code: "PROBE_ALREADY_ANSWERED" });
    });

    it("uses safe fallback remark if guardrail fails", async () => {
        vi.mocked((db as any).where).mockResolvedValueOnce([{ id: "p1", userId: "u1", response: null, question: "Q" }]);
        vi.mocked((db as any).where).mockResolvedValueOnce([]);
        vi.mocked(evaluateProbeResponse).mockResolvedValueOnce({ assessment: "weak", remark: "Bad!" });
        vi.mocked(checkRemarkTone).mockResolvedValueOnce({ passed: false, reason: "Harsh" });
        
        vi.mocked((db as any).where).mockReturnValueOnce({
            returning: vi.fn().mockResolvedValueOnce([{ id: "p1" }])
        } as any);

        await submitProbeResponse("p1", "u1", "resp");
        expect((db as any).set).toHaveBeenLastCalledWith(expect.objectContaining({ remark: "Keep exploring — every attempt builds understanding." }));
    });
});
