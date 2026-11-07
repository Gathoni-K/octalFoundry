import { Router } from "express";
import { createTimetableHandler, confirmTimetableEntryHandler, getTimetableImageUrlHandler, getMyTimetableEntriesHandler } from "../controllers/timetableController.js";
import { getTodaysTimetableHandler } from "../controllers/todaysTimetableController.js";
import { timetableRateLimit } from "../middleware/timetableRateLimit.js";

const router = Router();

router.get("/entries", getMyTimetableEntriesHandler);
router.post("/timetables", timetableRateLimit, createTimetableHandler);
router.patch("/timetable-entries/:entryId/confirm", confirmTimetableEntryHandler);
router.get("/timetables/:id/image-url", getTimetableImageUrlHandler);
router.get("/today", getTodaysTimetableHandler);

export default router;
