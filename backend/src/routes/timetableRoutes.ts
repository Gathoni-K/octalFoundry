import { Router } from "express";
import { createTimetableHandler, confirmTimetableEntryHandler } from "../controllers/timetableController.js";
import { getTimetableImageUrlHandler } from "../controllers/timetableController.js";
import { getTodaysTimetableHandler } from "../controllers/todaysTimetableController.js";
import { timetableRateLimit } from "../middleware/timetableRateLimit.js";

const router = Router();

router.post("/timetables", timetableRateLimit, createTimetableHandler);
router.patch("/timetable-entries/:entryId/confirm", confirmTimetableEntryHandler);
router.get("/timetables/:id/image-url", getTimetableImageUrlHandler);
router.get("/today", getTodaysTimetableHandler);

export default router;
