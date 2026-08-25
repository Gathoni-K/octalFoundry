import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { getTodaysProbeHandler, submitProbeResponseHandler, getConceptMasteryHandler } from "../controllers/probeController.js";
import { probeRateLimit } from "../middleware/probeRateLimit.js";

const router = Router();

router.use(authMiddleware);

router.post("/probes/today", probeRateLimit, getTodaysProbeHandler);
router.get("/probes/mastery", probeRateLimit, getConceptMasteryHandler);
router.post("/probes/:probeId/response", probeRateLimit, submitProbeResponseHandler);

export default router;

