import { supabase } from "../../lib/supabaseClient";
import { ApiError } from "../../lib/apiClient";
import { createTimetable } from "../../api/timetable";
import { useModuleStore } from "../../store/StoreGlobleState";


export const handleUpload = async (file: File | null): Promise<boolean> => {
    if (!file) {
        alert("No file selected!");
        return false;
    }

    if (!file.type.startsWith("image/")) {
        alert("Only image files (PNG, JPEG) are supported right now. PDF support is coming soon.");
        return false;
    }

    const { setModules } = useModuleStore.getState();

    const { data: { session } } = await supabase.auth.getSession();

    if (!session) {
        alert("You must be logged in to upload a timetable.");
        return false;
    }

    const filePath = `${session.user.id}/${crypto.randomUUID()}-${file.name}`;

    try {
        const { error: uploadError } = await supabase.storage
        .from("timetable-images")
        .upload(filePath, file);

        if (uploadError) {
            console.error("Supabase Storage Upload Error:", uploadError);
            throw new ApiError(uploadError.message, "STORAGE_UPLOAD_ERROR", 500);
        }

        const result = await createTimetable({
            sourceImagePath: filePath,
        });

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
        if (err instanceof ApiError) {
            if (err.code === "RATE_LIMIT") {
                alert("You've uploaded too many timetables recently. Please wait before trying again.");
            } else {
                alert(`Upload failed: ${err.message}`);
            }
        } else {
            alert("Something went wrong uploading your timetable. Please try again.");
        }
        return false;
    }
};