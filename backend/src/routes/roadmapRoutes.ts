import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { createRoadmapHandler, getActiveRoadmapHandler, getMilestonesHandler, retryRoadmapHandler } from "../controllers/roadmapController.js";
import { trackActivity } from "../middleware/trackActivity.js";

const router = Router();

router.use(authMiddleware);

router.post("/roadmaps", trackActivity("create_roadmap"), createRoadmapHandler);
router.post("/roadmaps/:roadmapId/retry", trackActivity("retry_roadmap"), retryRoadmapHandler);
router.get("/roadmaps/active", trackActivity("view_roadmap"), getActiveRoadmapHandler);
router.get("/roadmaps/:roadmapId/milestones", trackActivity("view_milestones"), getMilestonesHandler);

export default router;