// routes/diagnosisRoutes.ts
import { Router } from "express";
import { createDiagnosisHandler, getStudentWeaknessesHandler } from "../controllers/diagnosisController.js";
import { aiChatHandler } from "../controllers/aiChatController.js";
import { diagnosisRateLimit } from "../middleware/diagnosisRateLimit.js";

const router = Router();
router.post("/diagnoses", diagnosisRateLimit, createDiagnosisHandler);
router.get("/weaknesses", getStudentWeaknessesHandler);
router.post("/chat", diagnosisRateLimit, aiChatHandler);

export default router;