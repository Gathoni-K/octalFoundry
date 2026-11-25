import { Router } from "express";
import { getAdminAiUsageHandler, getAdminAnalyticsHandler } from "../controllers/adminAiUsageController.js";

const router = Router();

router.get("/ai-usage", getAdminAiUsageHandler);
router.get("/analytics", getAdminAnalyticsHandler);

export default router;

