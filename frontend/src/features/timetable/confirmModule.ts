import { apiClient, ApiError } from "../../lib/apiClient";
import { useModuleStore } from "../../store/StoreGlobleState";
import type {  DayOfWeek } from "../../store/StoreGlobleState"

interface ConfirmModuleCorrections {
    dayOfWeek?: DayOfWeek;
    startTime?: string;
    endTime?: string;
    unitName?: string;
    location?: string | null;
    instructor?: string | null;
}

export const confirmModule = async (entryId: string, corrections?: ConfirmModuleCorrections) => {
    const { updateModule } = useModuleStore.getState();

    try {
        await apiClient.patch(`/timetable-entries/${entryId}/confirm`, corrections ?? {});
        updateModule(entryId, { ...corrections, confirmed: true });
    } catch (err) {
        if (err instanceof ApiError) {
        alert(`Could not confirm this entry: ${err.message}`);
        } else {
        alert("Something went wrong confirming this entry.");
        }
    }
};