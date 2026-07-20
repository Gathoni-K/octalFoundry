// routes/diagnosisRoutes.ts
import { Router } from "express";
import { createDiagnosisHandler } from "../controllers/diagnosisController.js";
import { diagnosisRateLimit } from "../middlewares/diagnosisRateLimit.js";

const router = Router();
router.post("/diagnoses", diagnosisRateLimit, createDiagnosisHandler);

export default router;