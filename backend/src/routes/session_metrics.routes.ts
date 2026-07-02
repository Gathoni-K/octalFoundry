import { Router } from "express";
import * as SessionMetricsController from "../controllers/session_metrics.controller.js";

const router = Router();

router.post("/", SessionMetricsController.createSessionMetrics);

export default router;
