import { supabase } from "../../lib/supabaseClient";
import { ApiError } from "../../lib/apiClient";
import { createTimetable } from "../../api/timetable";
import { useModuleStore } from "../../store/StoreGlobleState";

/**
 * Sanitizes a raw filename into a safe Supabase Storage object key segment.
 * Supabase Storage writes the object path into a Postgres `name` column;
 * spaces and certain Unicode sequences trigger error 22023 (invalid_parameter_value).
 *
 * "WhatsApp Image 2026-09-04 at 20.19.32.jpeg"
 *   → "WhatsApp-Image-2026-09-04-at-20-19-32.jpeg"
 */
function buildSafeObjectPath(userId: string, originalName: string): string {
    const ext = (originalName.split('.').pop() ?? 'bin').toLowerCase();
    const base = originalName
        .replace(/\.[^/.]+$/, '')            // strip extension
        .normalize('NFKD')                   // decompose Unicode (é → e + ́)
        .replace(/[\u0300-\u036f]/g, '')     // strip combining diacritical marks
        .replace(/[^\w.-]+/g, '-')           // spaces & special chars → hyphen
        .replace(/-+/g, '-')                 // collapse consecutive hyphens
        .replace(/^-|-$/g, '')               // trim leading/trailing hyphens
        .slice(0, 80)                         // guard against 255-byte key limit
        || 'file';
    return `${userId}/${crypto.randomUUID()}-${base}.${ext}`;
}

export interface UploadOptions {
    onProgress?: (percent: number) => void;
    signal?: AbortSignal;
}

export const handleUpload = async (
    file: File | null,
    options?: UploadOptions
): Promise<boolean> => {
    if (!file) {
        throw new ApiError("No file selected", "NO_FILE", 400);
    }

    if (!file.type.startsWith("image/")) {
        throw new ApiError("Only image files (PNG, JPEG) are supported right now.", "UNSUPPORTED_TYPE", 400);
    }

    if (file.size > 10 * 1024 * 1024) {
        throw new ApiError("File exceeds the 10MB limit. Please choose a smaller image.", "FILE_TOO_LARGE", 400);
    }

    if (options?.signal?.aborted) {
        throw new DOMException("Upload cancelled", "AbortError");
    }

    const { setModules } = useModuleStore.getState();

    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
        throw new ApiError("You must be logged in to upload a timetable.", "AUTH_ERROR", 401);
    }

    const filePath = buildSafeObjectPath(session.user.id, file.name);

    try {
        options?.onProgress?.(15);

        if (options?.signal?.aborted) {
            throw new DOMException("Upload cancelled", "AbortError");
        }

        options?.onProgress?.(45);

        const { error: uploadError } = await supabase.storage
            .from("timetable-images")
            .upload(filePath, file);

        if (uploadError) {
            console.error("Supabase Storage Upload Error:", uploadError);
            throw new ApiError(uploadError.message, "STORAGE_UPLOAD_ERROR", 500);
        }

        if (options?.signal?.aborted) {
            throw new DOMException("Upload cancelled", "AbortError");
        }

        options?.onProgress?.(100);

        const result = await createTimetable({
            sourceImagePath: filePath,
        });

        if (options?.signal?.aborted) {
            throw new DOMException("Upload cancelled", "AbortError");
        }

        if (!result || !result.entries) {
            console.error("Invalid API response format from createTimetable:", result);
            throw new ApiError("Failed to parse timetable entries from server.", "INVALID_RESPONSE", 500);
        }

        setModules(
            result.entries.map((e) => ({
                id: e.id,
                dayOfWeek: e.dayOfWeek,
                startTime: e.startTime,
                endTime: e.endTime,
                unitName: e.unitName,
                location: e.location,
                instructor: e.instructor,
                moduleType: e.moduleType,
                certainty: e.certainty,
                confirmed: e.confirmed,
            }))
        );

        return true;
    } catch (err) {
        console.error("Timetable Upload Failure:", err);
        throw err;
    }
};
