import { Router } from "express";
import { aiChatHandler } from "../controllers/aiChatController.js";
import { diagnosisRateLimit } from "../middleware/diagnosisRateLimit.js";

const router = Router();
router.post("/chat", diagnosisRateLimit, aiChatHandler);

export default router;

