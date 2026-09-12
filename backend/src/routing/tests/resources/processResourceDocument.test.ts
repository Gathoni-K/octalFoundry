import { describe, it, expect, vi, beforeEach } from "vitest";
import { processResourceDocument } from "../../../features/ai/resources/processResourceDocument.js";
import { db } from "../../../db/client.js";
import { resourceDocuments, resourceChunks } from "../../../db/schema/resources/schema.js";
import { supabaseAdmin } from "../../../lib/supabaseAdmin.js";
import { embedMany } from "ai";
import { AppError, AIProviderError } from "../../../middleware/errorHandler.js";

vi.mock("../../../db/client.js", () => {
    const insertMock = vi.fn().mockReturnThis();
    const valuesMock = vi.fn().mockReturnThis();
    const returningMock = vi.fn();
    const updateMock = vi.fn().mockReturnThis();
    const setMock = vi.fn().mockReturnThis();
    const whereMock = vi.fn().mockReturnThis();
    const catchMock = vi.fn();

    return {
        db: {
            insert: insertMock,
            values: valuesMock,
            returning: returningMock,
            update: updateMock,
            set: setMock,
            where: whereMock,
            catch: catchMock,
        },
    };
});

vi.mock("../../../lib/supabaseAdmin.js", () => ({
    supabaseAdmin: {
        storage: {
            from: vi.fn().mockReturnThis(),
            download: vi.fn(),
        },
    },
}));

vi.mock("ai", () => ({
    embedMany: vi.fn(),
}));

vi.mock("pdf-parse", () => ({
    default: vi.fn(),
}));

// Mock pdf-parse directly
import * as pdfModule from "pdf-parse";

describe("processResourceDocument", () => {
    const mockUserId = "user-123";
    const mockDocumentId = "doc-123";

    beforeEach(() => {
        vi.clearAllMocks();

        const returningMock = (db as any).returning;
        returningMock.mockResolvedValueOnce([{ id: mockDocumentId }]);
        
        const catchMock = (db as any).catch;
        catchMock.mockResolvedValue(undefined);
    });

    it("should process document, chunk it, generate embeddings and insert chunks", async () => {
        const textContent = "This is chunk one. ".repeat(30) + "This is chunk two. ".repeat(30);
        
        (supabaseAdmin.storage.from as any)().download.mockResolvedValueOnce({
            data: new Blob([textContent], { type: "text/plain" }),
            error: null,
        });

        const mockEmbeddings = [
            Array(768).fill(0.1),
            Array(768).fill(0.2),
        ];

        vi.mocked(embedMany).mockResolvedValueOnce({
            embeddings: mockEmbeddings,
            values: ["chunk1", "chunk2"],
            usage: { tokens: 100 },
        } as any);

        const resultId = await processResourceDocument(mockUserId, "Test Doc", "test.txt");

        expect(resultId).toBe(mockDocumentId);
        expect(embedMany).toHaveBeenCalledTimes(1);

        expect(db.insert).toHaveBeenCalledTimes(2); // One for doc, one for chunks
        expect(db.update).toHaveBeenCalledTimes(1);
        
        // verify it marked as ready
        const setMock = (db.update as any)().set;
        expect(setMock).toHaveBeenCalledWith({ status: "ready" });
    });

    it("should fail and mark document as failed on storage error", async () => {
        (supabaseAdmin.storage.from as any)().download.mockResolvedValueOnce({
            data: null,
            error: new Error("Network error"),
        });

        await expect(processResourceDocument(mockUserId, "Test Doc", "test.txt"))
            .rejects.toThrow(AppError);

        const setMock = (db.update as any)().set;
        expect(setMock).toHaveBeenCalledWith({ status: "failed" });
        expect(embedMany).not.toHaveBeenCalled();
    });

    it("should fail on unsupported file format", async () => {
        (supabaseAdmin.storage.from as any)().download.mockResolvedValueOnce({
            data: new Blob(["image data"]),
            error: null,
        });

        await expect(processResourceDocument(mockUserId, "Test Doc", "test.jpg"))
            .rejects.toThrow(AppError);

        const setMock = (db.update as any)().set;
        expect(setMock).toHaveBeenCalledWith({ status: "failed" });
    });

    it("should fail and update status if document yields empty text", async () => {
        (supabaseAdmin.storage.from as any)().download.mockResolvedValueOnce({
            data: new Blob(["   "]),
            error: null,
        });

        await expect(processResourceDocument(mockUserId, "Test Doc", "test.txt"))
            .rejects.toThrow(AppError);

        const setMock = (db.update as any)().set;
        expect(setMock).toHaveBeenCalledWith({ status: "failed" });
        expect(embedMany).not.toHaveBeenCalled();
    });

    it("should fail and NOT insert chunks if embedding generation fails", async () => {
        const textContent = "Valid text content that can be chunked";
        
        (supabaseAdmin.storage.from as any)().download.mockResolvedValueOnce({
            data: new Blob([textContent], { type: "text/plain" }),
            error: null,
        });

        vi.mocked(embedMany).mockRejectedValueOnce(new Error("API limits exceeded"));

        await expect(processResourceDocument(mockUserId, "Test Doc", "test.txt"))
            .rejects.toThrow(AIProviderError);

        // db.insert should only be called ONCE (for the document creation), NOT twice (no chunks inserted)
        expect(db.insert).toHaveBeenCalledTimes(1);

        const setMock = (db.update as any)().set;
        expect(setMock).toHaveBeenCalledWith({ status: "failed" });
    });

    it("should correctly parse PDF documents", async () => {
        (supabaseAdmin.storage.from as any)().download.mockResolvedValueOnce({
            data: new Blob(["fake pdf binary"]),
            error: null,
        });

        vi.mocked((pdfModule as any).default).mockResolvedValueOnce({ text: "Extracted PDF content" } as any);

        vi.mocked(embedMany).mockResolvedValueOnce({
            embeddings: [Array(768).fill(0.1)],
            values: ["Extracted PDF content"],
        } as any);

        const resultId = await processResourceDocument(mockUserId, "Test PDF", "test.pdf");

        expect(resultId).toBe(mockDocumentId);
        expect((pdfModule as any).default).toHaveBeenCalledTimes(1);
    });
});
