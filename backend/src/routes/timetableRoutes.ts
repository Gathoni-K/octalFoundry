import { Router } from "express";
import {
    createTimetableHandler,
    confirmTimetableEntryHandler,
    getTimetableImageUrlHandler,
    getMyTimetableEntriesHandler,
} from "../controllers/timetableController.js";
import { getTodaysTimetableHandler } from "../controllers/todaysTimetableController.js";
import {
    createSessionHandler,
    deleteSessionHandler,
    patchSessionHandler,
    cancelSessionHandler,
    revertSessionHandler,
    addExtraSessionHandler,
    getScheduleHandler,
} from "../controllers/sessionController.js";
import { timetableRateLimit } from "../middleware/timetableRateLimit.js";
import { trackActivity } from "../middleware/trackActivity.js";

const router = Router();

// ─── Legacy / existing routes (kept for backward compatibility) ───────────────
router.get("/entries", trackActivity("view_timetable"), getMyTimetableEntriesHandler);
router.post("/timetables", timetableRateLimit, trackActivity("upload_timetable"), createTimetableHandler);

// Old confirm route: `:entryId` accepts both legacy-entry-ids and session-ids.
router.patch("/timetable-entries/:entryId/confirm", confirmTimetableEntryHandler);

router.get("/timetables/:id/image-url", getTimetableImageUrlHandler);
router.get("/today", getTodaysTimetableHandler);

// ─── New session routes ───────────────────────────────────────────────────────
router.post("/sessions", createSessionHandler);
router.delete("/sessions/:id", deleteSessionHandler);
router.patch("/sessions/:id", patchSessionHandler);
router.post("/sessions/:id/cancel", cancelSessionHandler);
router.post("/sessions/:id/revert", revertSessionHandler);
router.post("/sessions/extra", addExtraSessionHandler);
router.get("/schedule", getScheduleHandler);

// New canonical confirm route (`:id` = session id or legacy entry id)
router.patch("/sessions/:id/confirm", confirmTimetableEntryHandler);

export default router;
