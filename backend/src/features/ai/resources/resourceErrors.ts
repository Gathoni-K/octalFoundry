export type ResourceErrorCode =
    | "DOCUMENT_PARSE_ERROR"
    | "PDF_PASSWORD_PROTECTED"
    | "EMPTY_DOCUMENT"
    | "STORAGE_ERROR"
    | "AI_PROVIDER_ERROR"
    | "PROCESSING_TIMEOUT"
    | "PROCESSING_FAILED";

export const RESOURCE_ERROR_MESSAGES: Record<ResourceErrorCode, string> = {
    DOCUMENT_PARSE_ERROR:
        "We could not read this PDF. It may be corrupted or in an unsupported format. Try exporting it again as a standard PDF.",
    PDF_PASSWORD_PROTECTED:
        "This PDF is password-protected. Remove the password lock and upload it again.",
    EMPTY_DOCUMENT:
        "No readable text was found in this PDF. Scanned image-only PDFs are not supported yet.",
    STORAGE_ERROR:
        "We could not download your uploaded file for processing. Please try uploading again.",
    AI_PROVIDER_ERROR:
        "Our text processing service is temporarily unavailable. Please try again in a few minutes.",
    PROCESSING_TIMEOUT:
        "Processing took too long and timed out. Try uploading a smaller or split PDF.",
    PROCESSING_FAILED:
        "Something went wrong while processing this file. Please try again, and if it keeps failing, try a smaller PDF.",
};

export function isResourceErrorCode(code: string): code is ResourceErrorCode {
    return Object.prototype.hasOwnProperty.call(RESOURCE_ERROR_MESSAGES, code);
}

export function getResourceErrorMessage(code: ResourceErrorCode): string {
    return RESOURCE_ERROR_MESSAGES[code];
}
