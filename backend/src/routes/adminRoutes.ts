import { Router } from "express";
import { getAdminAiUsageHandler } from "../controllers/adminAiUsageController.js";

const router = Router();

router.get("/ai-usage", getAdminAiUsageHandler);

export default router;

