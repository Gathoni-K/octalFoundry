/**
 * Formats a Postgres TIME value from Drizzle into HH:mm.
 *
 * Drizzle returns TIME columns as strings in one of these shapes:
 *   "HH:MM:SS"      – from a plain `time` column (no timezone)
 *   "HH:MM"         – already short (defensive)
 *
 * We always want exactly "HH:MM" for the API surface.
 */
export function toHHmm(value: string): string {
    // Split on ":" and take the first two parts.
    const parts = value.split(":");
    if (parts.length < 2) {
        throw new Error(`toHHmm: unexpected time value "${value}"`);
    }
    return `${parts[0]}:${parts[1]}`;
}

export interface NormalizedSessionTimes {
    startTime: string;
    endTime: string;
    wasAdjusted: boolean;
}

/**
 * Normalizes session start and end times using the exact same rule as migration 0008:
 * 1. Any time before 07:00 gets +12 hours (PM wrap fix from OCR).
 * 2. Start is LEAST(norm_start, norm_end).
 * 3. End is GREATEST(norm_start, norm_end), or +1 hour if start == end.
 *
 * If either time was adjusted from the raw input (or raw endTime <= startTime),
 * wasAdjusted is true, indicating the session must be flagged as 'needs_review'.
 */
export function normalizeSessionTimes(rawStart: string, rawEnd: string): NormalizedSessionTimes {
    const sHHmm = toHHmm(rawStart);
    const eHHmm = toHHmm(rawEnd);

    const adjustBefore07 = (t: string): { time: string; changed: boolean } => {
        const [hStr, mStr] = t.split(":");
        const h = parseInt(hStr, 10);
        if (h < 7) {
            const newH = String(h + 12).padStart(2, "0");
            return { time: `${newH}:${mStr}`, changed: true };
        }
        return { time: `${String(h).padStart(2, "0")}:${mStr}`, changed: false };
    };

    const normS = adjustBefore07(sHHmm);
    const normE = adjustBefore07(eHHmm);

    let start = normS.time;
    let end = normE.time;

    let orderAdjusted = false;
    if (start > end) {
        // Swap if inverted
        const tmp = start;
        start = end;
        end = tmp;
        orderAdjusted = true;
    } else if (start === end) {
        // Add 1 hour if equal; if it would wrap past midnight, clamp to 23:59
        const [hStr, mStr] = start.split(":");
        const h = parseInt(hStr, 10);
        if (h >= 23) {
            end = "23:59";
        } else {
            end = `${String(h + 1).padStart(2, "0")}:${mStr}`;
        }
        orderAdjusted = true;
    }

    const rawEndEarlierOrEqual = eHHmm <= sHHmm;
    const wasAdjusted = normS.changed || normE.changed || orderAdjusted || rawEndEarlierOrEqual;

    return {
        startTime: start,
        endTime: end,
        wasAdjusted,
    };
}
