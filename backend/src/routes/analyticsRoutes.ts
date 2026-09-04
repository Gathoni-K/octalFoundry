import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { getAnalyticsSummaryHandler } from "../controllers/analyticsController.js";

const router = Router();

router.use(authMiddleware);

router.get("/summary", getAnalyticsSummaryHandler);

export default router;
