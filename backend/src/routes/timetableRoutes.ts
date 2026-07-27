import { Router } from "express";
import { createTimetableHandler, confirmTimetableEntryHandler } from "../controllers/timetableController.js";
import { timetableRateLimit } from "../middlewares/timetableRateLimit.js";

const router = Router();

router.post("/timetables", timetableRateLimit, createTimetableHandler);
router.patch("/timetable-entries/:entryId/confirm", confirmTimetableEntryHandler);

export default router;