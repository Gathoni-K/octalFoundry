import { supabaseAdmin } from "../../../lib/supabaseAdmin.js";
import { AppError } from "../../../middleware/errorHandler.js";
import { PDFParse, PasswordException } from "pdf-parse";
import { getResourceErrorMessage } from "./resourceErrors.js";

export async function extractDocumentContent(
    sourceFilePath: string,
    bucket: string = "resource-documents"
): Promise<string> {
    const downloadStart = Date.now();
    const { data: fileData, error: downloadError } = await supabaseAdmin.storage
        .from(bucket)
        .download(sourceFilePath);

    if (downloadError || !fileData) {
        console.error(`[Resource] Storage download failed for ${sourceFilePath}:`, downloadError);
        throw new AppError(getResourceErrorMessage("STORAGE_ERROR"), 500, "STORAGE_ERROR");
    }

    const arrayBuffer = await fileData.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const downloadMs = Date.now() - downloadStart;
    const rssAfterDownloadMb = (process.memoryUsage().rss / (1024 * 1024)).toFixed(1);
    console.log(`[Resource] Downloaded ${sourceFilePath}: size=${buffer.byteLength} bytes, elapsed=${downloadMs}ms, rss=${rssAfterDownloadMb}MB`);

    if (sourceFilePath.toLowerCase().endsWith(".pdf")) {
        const parseStart = Date.now();
        const parser = new PDFParse({ data: buffer });
        try {
            const parsed = await parser.getText();
            const parseMs = Date.now() - parseStart;
            const rssAfterParseMb = (process.memoryUsage().rss / (1024 * 1024)).toFixed(1);
            console.log(`[Resource] Parsed PDF ${sourceFilePath}: textLength=${parsed.text.length}, elapsed=${parseMs}ms, rss=${rssAfterParseMb}MB`);
            return parsed.text;
        } catch (err) {
            console.error(`[Resource] PDF parse error for ${sourceFilePath}:`, err instanceof Error ? err.stack ?? err.message : err);
            if (err instanceof PasswordException) {
                throw new AppError(getResourceErrorMessage("PDF_PASSWORD_PROTECTED"), 400, "PDF_PASSWORD_PROTECTED");
            }
            throw new AppError(getResourceErrorMessage("DOCUMENT_PARSE_ERROR"), 400, "DOCUMENT_PARSE_ERROR");
        } finally {
            await parser.destroy();
        }
    } else if (sourceFilePath.toLowerCase().endsWith(".txt") || sourceFilePath.toLowerCase().endsWith(".md")) {
        const text = buffer.toString("utf-8");
        const rssAfterParseMb = (process.memoryUsage().rss / (1024 * 1024)).toFixed(1);
        console.log(`[Resource] Read text ${sourceFilePath}: textLength=${text.length}, rss=${rssAfterParseMb}MB`);
        return text;
    } else {
        throw new AppError(getResourceErrorMessage("DOCUMENT_PARSE_ERROR"), 400, "DOCUMENT_PARSE_ERROR");
    }
}
