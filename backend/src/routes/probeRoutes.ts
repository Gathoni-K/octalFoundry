import { Router } from "express";
import { trackActivity } from "../middleware/trackActivity.js";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { getTodaysProbeHandler, submitProbeResponseHandler, getConceptMasteryHandler } from "../controllers/probeController.js";
import { probeRateLimit } from "../middleware/probeRateLimit.js";

const router = Router();

router.use(authMiddleware);

router.post("/today", probeRateLimit, getTodaysProbeHandler);
router.post("/probes/today", probeRateLimit, getTodaysProbeHandler);
router.get("/mastery", probeRateLimit, getConceptMasteryHandler);
router.get("/probes/mastery", probeRateLimit, getConceptMasteryHandler);
router.post("/:probeId/response", probeRateLimit, trackActivity("submit_probe_answer"), submitProbeResponseHandler);
router.post("/probes/:probeId/response", probeRateLimit, trackActivity("submit_probe_answer"), submitProbeResponseHandler);

export default router;

