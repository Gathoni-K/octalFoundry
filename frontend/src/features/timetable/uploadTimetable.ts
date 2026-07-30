import { supabase } from "../../lib/supabaseClient";
import { apiClient, ApiError } from "../../lib/apiClient";
import { useModuleStore } from "../../store/StoreGlobleState";
import type { DayOfWeek, ModuleType, CertaintyLevel} from "../../store/StoreGlobleState";

interface CreateTimetableResponse {
    timetableId: string;
    entries: {
        id: string;
        dayOfWeek: DayOfWeek;
        startTime: string;
        endTime: string;
        unitName: string;
        location: string | null;
        instructor: string | null;
        moduleType: ModuleType;
        certainty: CertaintyLevel;
        confirmed: boolean;
    }[];
}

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
        throw new ApiError(uploadError.message, "STORAGE_UPLOAD_ERROR", 500);
        }

        const result = await apiClient.post<CreateTimetableResponse>("/timetables", {
        sourceImagePath: filePath,
        });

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