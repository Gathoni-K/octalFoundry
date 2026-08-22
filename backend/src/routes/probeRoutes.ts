import { Router } from "express";
import { requireAuth } from "../middleware/authMiddleware.js";
import { getTodaysProbeHandler, submitProbeResponseHandler } from "../controllers/probeController.js";
import { probeRateLimit } from "../middleware/probeRateLimit.js";

const router = Router();

router.use(requireAuth);

router.post("/probes/today", probeRateLimit, getTodaysProbeHandler);
router.post("/probes/:probeId/response", probeRateLimit, submitProbeResponseHandler);

export default router;
