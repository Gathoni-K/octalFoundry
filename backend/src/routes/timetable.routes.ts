import { Router } from "express";
import * as TimetableController from "../controllers/timetable.controller.js";

const router = Router();

router.post("/", TimetableController.createTimetable);
router.get("/:id", TimetableController.getTimetableById);
router.get("/user/:userId", TimetableController.getTimetablesByUser);
router.put("/:id", TimetableController.updateTimetable);
router.delete("/:id", TimetableController.deleteTimetable);

export default router;
