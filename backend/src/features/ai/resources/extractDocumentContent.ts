import { supabaseAdmin } from "../../../lib/supabaseAdmin.js";
import { AppError } from "../../../middleware/errorHandler.js";
import { PDFParse } from "pdf-parse";

export async function extractDocumentContent(
    sourceFilePath: string,
    bucket: string = "resource-documents"
): Promise<string> {
    const { data: fileData, error: downloadError } = await supabaseAdmin.storage
        .from(bucket)
        .download(sourceFilePath);

    if (downloadError || !fileData) {
        throw new AppError("Failed to access uploaded document", 500, "STORAGE_ERROR");
    }

    const arrayBuffer = await fileData.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    if (sourceFilePath.toLowerCase().endsWith(".pdf")) {
        const parser = new PDFParse({ data: buffer });
        try {
            const parsed = await parser.getText();
            return parsed.text;
        } catch (err) {
            throw new AppError("Failed to parse PDF document", 400, "DOCUMENT_PARSE_ERROR");
        } finally {
            await parser.destroy();
        }
    } else if (sourceFilePath.toLowerCase().endsWith(".txt") || sourceFilePath.toLowerCase().endsWith(".md")) {
        return buffer.toString("utf-8");
    } else {
        throw new AppError("Unsupported document format", 400, "UNSUPPORTED_FORMAT");
    }
}
