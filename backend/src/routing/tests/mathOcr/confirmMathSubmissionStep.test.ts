import { describe, it, expect, vi, beforeEach } from "vitest";
import { confirmMathSubmissionStep } from "../../../features/ai/mathOcr/confirmMathSubmissionStep.js";
import { db } from "../../../db/client.js";

vi.mock("../../../db/client", () => ({
    db: { select: vi.fn(), update: vi.fn() }
}));

function selectSingleRow(rows: any[]) {
    return {
        from: vi.fn().mockReturnValue({
            where: vi.fn().mockReturnValue({
                innerJoin: vi.fn().mockReturnValue({
                    where: vi.fn().mockResolvedValue(rows)
                })
            })
        })
    };
}

function updateChain() {
    return { set: vi.fn().mockReturnValue({ where: vi.fn().mockResolvedValue(undefined) }) };
}

describe("confirmMathSubmissionStep", () => {
    beforeEach(() => {
        vi.mocked(db.select).mockReset();
        vi.mocked(db.update).mockReset();
    });

    it("throws NOT_FOUND when step missing", async () => {
        vi.mocked(db.select).mockReturnValueOnce({
            from: vi.fn().mockReturnValue({
                where: vi.fn().mockResolvedValue([])
            })
        } as any);
        await expect(confirmMathSubmissionStep("u1", "s1")).rejects.toMatchObject({ code: "NOT_FOUND" });
    });

    it("throws FORBIDDEN when ownership mismatches", async () => {
        vi.mocked(db.select)
            .mockReturnValueOnce({
                from: vi.fn().mockReturnValue({
                    where: vi.fn().mockResolvedValue([{ submissionId: "sub1" }])
                })
            } as any)
            .mockReturnValueOnce({
                from: vi.fn().mockReturnValue({
                    innerJoin: vi.fn().mockReturnValue({
                        where: vi.fn().mockResolvedValue([{ userId: "someone-else" }])
                    })
                })
            } as any);

        await expect(confirmMathSubmissionStep("u1", "s1")).rejects.toMatchObject({ code: "FORBIDDEN" });
    });

    it("updates confirmed: true when valid and no corrections", async () => {
        vi.mocked(db.select)
            .mockReturnValueOnce({
                from: vi.fn().mockReturnValue({
                    where: vi.fn().mockResolvedValue([{ submissionId: "sub1" }])
                })
            } as any)
            .mockReturnValueOnce({
                from: vi.fn().mockReturnValue({
                    innerJoin: vi.fn().mockReturnValue({
                        where: vi.fn().mockResolvedValue([{ userId: "u1" }])
                    })
                })
            } as any);

        const updateMock = updateChain();
        vi.mocked(db.update).mockReturnValueOnce(updateMock as any);

        await confirmMathSubmissionStep("u1", "s1");
        expect(updateMock.set).toHaveBeenCalledWith({ confirmed: true });
    });

    it("spreads corrections and confirms", async () => {
        vi.mocked(db.select)
            .mockReturnValueOnce({
                from: vi.fn().mockReturnValue({
                    where: vi.fn().mockResolvedValue([{ submissionId: "sub1" }])
                })
            } as any)
            .mockReturnValueOnce({
                from: vi.fn().mockReturnValue({
                    innerJoin: vi.fn().mockReturnValue({
                        where: vi.fn().mockResolvedValue([{ userId: "u1" }])
                    })
                })
            } as any);

        const updateMock = updateChain();
        vi.mocked(db.update).mockReturnValueOnce(updateMock as any);

        await confirmMathSubmissionStep("u1", "s1", { content: "fixed" });
        expect(updateMock.set).toHaveBeenCalledWith({ content: "fixed", confirmed: true });
    });
});
