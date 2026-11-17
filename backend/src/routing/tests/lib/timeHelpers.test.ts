import { describe, it, expect } from "vitest";
import { toHHmm, normalizeSessionTimes } from "../../../lib/timeHelpers.js";

describe("toHHmm", () => {
    it("strips seconds from HH:MM:SS", () => {
        expect(toHHmm("09:30:00")).toBe("09:30");
        expect(toHHmm("13:00:00")).toBe("13:00");
        expect(toHHmm("00:00:00")).toBe("00:00");
        expect(toHHmm("23:59:59")).toBe("23:59");
    });

    it("passes through HH:MM unchanged", () => {
        expect(toHHmm("09:30")).toBe("09:30");
        expect(toHHmm("13:00")).toBe("13:00");
    });

    it("throws on a completely malformed value", () => {
        expect(() => toHHmm("not-a-time")).toThrow();
    });
});

describe("normalizeSessionTimes", () => {
    it("leaves standard daytime hours unchanged with wasAdjusted false", () => {
        const res = normalizeSessionTimes("09:00", "11:00");
        expect(res).toEqual({
            startTime: "09:00",
            endTime: "11:00",
            wasAdjusted: false,
        });
    });

    it("adds +12h to times before 07:00 with wasAdjusted true", () => {
        const res = normalizeSessionTimes("02:00", "04:00");
        expect(res).toEqual({
            startTime: "14:00",
            endTime: "16:00",
            wasAdjusted: true,
        });
    });

    it("resolves OCR 12-hour wrap where end time is before 07:00", () => {
        const res = normalizeSessionTimes("14:00", "04:00");
        expect(res).toEqual({
            startTime: "14:00",
            endTime: "16:00",
            wasAdjusted: true,
        });
    });

    it("adds +1h when start and end times are identical", () => {
        const res = normalizeSessionTimes("10:00", "10:00");
        expect(res).toEqual({
            startTime: "10:00",
            endTime: "11:00",
            wasAdjusted: true,
        });
    });

    it("swaps inverted start and end times", () => {
        const res = normalizeSessionTimes("16:00", "14:00");
        expect(res).toEqual({
            startTime: "14:00",
            endTime: "16:00",
            wasAdjusted: true,
        });
    });

    it("clamps end time to 23:59 when identical times at 23:00 would wrap past midnight", () => {
        const res = normalizeSessionTimes("23:00", "23:00");
        expect(res).toEqual({
            startTime: "23:00",
            endTime: "23:59",
            wasAdjusted: true,
        });
    });
});
