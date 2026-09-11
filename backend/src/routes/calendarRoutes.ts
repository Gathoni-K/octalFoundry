import { Router } from "express";
import { getCalendarModeHandler } from "../controllers/calendarController.js";

const router = Router();

router.get("/mode", getCalendarModeHandler);

export default router;
