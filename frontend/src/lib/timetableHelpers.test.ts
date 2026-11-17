import { describe, it, expect } from "vitest";
import {
    validateSessionTimes,
    getChangedFields,
    sortReviewModules,
    findOverlappingModules,
    capitalizeDay,
    formatCategoryLabel,
    formatTimeRange,
    type DraftSessionValues,
} from "./timetableHelpers.js";
import type { Module } from "../store/StoreGlobleState.js";

describe("validateSessionTimes", () => {
    it("returns null for valid start and end times", () => {
        expect(validateSessionTimes("09:00", "11:00")).toBeNull();
        expect(validateSessionTimes("13:30", "15:00")).toBeNull();
    });

    it("returns an error if start time is missing", () => {
        expect(validateSessionTimes("", "11:00")).toBe("Start time is required");
    });

    it("returns an error if end time is missing", () => {
        expect(validateSessionTimes("09:00", "")).toBe("End time is required");
    });

    it("returns an error if end time is equal to or before start time", () => {
        expect(validateSessionTimes("11:00", "11:00")).toBe("End time must be after start time");
        expect(validateSessionTimes("12:00", "10:00")).toBe("End time must be after start time");
    });
});

describe("getChangedFields", () => {
    const baseModule: Module = {
        id: "session-1",
        legacyEntryId: "legacy-1",
        unitName: "Data Structures",
        dayOfWeek: "monday",
        startTime: "09:00",
        endTime: "11:00",
        location: "Hall A",
        instructor: "Dr. Smith",
        moduleType: "lecture",
        certainty: "high",
        confirmed: false,
    };

    it("returns empty object when no changes are made", () => {
        const draft: DraftSessionValues = {
            unitName: "Data Structures",
            dayOfWeek: "monday",
            startTime: "09:00",
            endTime: "11:00",
            location: "Hall A",
            instructor: "Dr. Smith",
            category: "lecture",
        };
        const changes = getChangedFields(baseModule, draft);
        expect(changes).toEqual({});
    });

    it("returns only changed fields and trims strings", () => {
        const draft: DraftSessionValues = {
            unitName: "  Advanced Data Structures  ",
            dayOfWeek: "tuesday",
            startTime: "10:00",
            endTime: "11:00",
            location: "Hall A",
            instructor: "Dr. Jane",
            category: "tutorial",
        };
        const changes = getChangedFields(baseModule, draft);
        expect(changes).toEqual({
            unitName: "Advanced Data Structures",
            dayOfWeek: "tuesday",
            startTime: "10:00",
            instructor: "Dr. Jane",
            category: "tutorial",
        });
    });

    it("normalizes empty location or instructor to null", () => {
        const draft: DraftSessionValues = {
            unitName: "Data Structures",
            dayOfWeek: "monday",
            startTime: "09:00",
            endTime: "11:00",
            location: "   ",
            instructor: "",
            category: "lecture",
        };
        const changes = getChangedFields(baseModule, draft);
        expect(changes).toEqual({
            location: null,
            instructor: null,
        });
    });
});

describe("sortReviewModules", () => {
    const mLow: Module = {
        id: "1",
        unitName: "CS101",
        dayOfWeek: "wednesday",
        startTime: "09:00",
        endTime: "10:00",
        location: null,
        instructor: null,
        moduleType: "lecture",
        certainty: "low",
        confirmed: false,
    };
    const mMed: Module = {
        id: "2",
        unitName: "CS102",
        dayOfWeek: "monday",
        startTime: "11:00",
        endTime: "12:00",
        location: null,
        instructor: null,
        moduleType: "lecture",
        certainty: "medium",
        confirmed: false,
    };
    const mHigh: Module = {
        id: "3",
        unitName: "CS103",
        dayOfWeek: "monday",
        startTime: "09:00",
        endTime: "10:00",
        location: null,
        instructor: null,
        moduleType: "lecture",
        certainty: "high",
        confirmed: false,
    };
    const mConfirmed: Module = {
        id: "4",
        unitName: "CS104",
        dayOfWeek: "monday",
        startTime: "08:00",
        endTime: "09:00",
        location: null,
        instructor: null,
        moduleType: "lecture",
        certainty: "low",
        confirmed: true,
    };

    it("sorts unconfirmed first (low -> medium -> high), then confirmed, with day/time ordering", () => {
        const sorted = sortReviewModules([mConfirmed, mHigh, mLow, mMed]);
        // Unconfirmed low first: mLow
        // Unconfirmed medium next: mMed
        // Unconfirmed high next: mHigh
        // Confirmed last: mConfirmed
        expect(sorted.map((m) => m.id)).toEqual(["1", "2", "3", "4"]);
    });

    it("sorts unconfirmed modules of the same certainty by day of week then start time", () => {
        const mHighTue: Module = {
            id: "high-tue",
            unitName: "Math",
            dayOfWeek: "tuesday",
            startTime: "08:00",
            endTime: "09:00",
            location: null,
            instructor: null,
            moduleType: "lecture",
            certainty: "high",
            confirmed: false,
        };
        const mHighMonLate: Module = {
            id: "high-mon-late",
            unitName: "Math",
            dayOfWeek: "monday",
            startTime: "14:00",
            endTime: "15:00",
            location: null,
            instructor: null,
            moduleType: "lecture",
            certainty: "high",
            confirmed: false,
        };
        const sorted = sortReviewModules([mHighTue, mHighMonLate, mHigh]);
        // All high certainty:
        // mHigh is monday 09:00
        // mHighMonLate is monday 14:00
        // mHighTue is tuesday 08:00
        expect(sorted.map((m) => m.id)).toEqual(["3", "high-mon-late", "high-tue"]);
    });
});

describe("findOverlappingModules", () => {
    const modules: Module[] = [
        {
            id: "m1",
            unitName: "Operating Systems",
            dayOfWeek: "monday",
            startTime: "09:00",
            endTime: "11:00",
            location: null,
            instructor: null,
            moduleType: "lecture",
            certainty: "high",
            confirmed: false,
        },
        {
            id: "m2",
            unitName: "Algorithms",
            dayOfWeek: "monday",
            startTime: "11:00",
            endTime: "13:00",
            location: null,
            instructor: null,
            moduleType: "lecture",
            certainty: "high",
            confirmed: false,
        },
        {
            id: "m3",
            unitName: "Databases",
            dayOfWeek: "tuesday",
            startTime: "09:00",
            endTime: "11:00",
            location: null,
            instructor: null,
            moduleType: "lecture",
            certainty: "high",
            confirmed: false,
        },
    ];

    it("detects overlap when times intersect on the same day", () => {
        // 10:00 - 12:00 overlaps with m1 (09:00-11:00)
        const overlap = findOverlappingModules(modules, null, "monday", "10:00", "12:00");
        expect(overlap?.id).toBe("m1");
    });

    it("returns null when adjacent (boundary touch without overlap)", () => {
        // 11:00 - 13:00 does not overlap with m1 (ends at 11:00)
        const overlap = findOverlappingModules(modules, "m2", "monday", "08:00", "09:00");
        expect(overlap).toBeNull();
    });

    it("ignores current module being edited", () => {
        // m1 editing its own time to 09:00-10:30 should not conflict with itself
        const overlap = findOverlappingModules(modules, "m1", "monday", "09:00", "10:30");
        expect(overlap).toBeNull();
    });

    it("returns null when on a different day", () => {
        // monday 09:00 - 11:00 does not conflict with tuesday 09:00 - 11:00
        const overlap = findOverlappingModules(modules, null, "wednesday", "09:00", "11:00");
        expect(overlap).toBeNull();
    });
});

describe("formatting helpers", () => {
    it("capitalizeDay capitalizes lowercase day strings", () => {
        expect(capitalizeDay("monday")).toBe("Monday");
        expect(capitalizeDay("THURSDAY")).toBe("Thursday");
        expect(capitalizeDay("")).toBe("");
    });

    it("formatCategoryLabel formats known and unknown types", () => {
        expect(formatCategoryLabel("lecture")).toBe("Lecture");
        expect(formatCategoryLabel("tutorial")).toBe("Tutorial");
        expect(formatCategoryLabel("lab")).toBe("Lab");
        expect(formatCategoryLabel("seminar")).toBe("Seminar");
        expect(formatCategoryLabel("other")).toBe("Other");
        expect(formatCategoryLabel(null)).toBe("Other");
    });

    it("formatTimeRange trims seconds to HH:mm", () => {
        expect(formatTimeRange("09:00:00", "11:00:00")).toBe("09:00 - 11:00");
        expect(formatTimeRange("14:30", "16:00")).toBe("14:30 - 16:00");
    });
});
