import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { createRoadmapHandler, getActiveRoadmapHandler, getMilestonesHandler } from "../controllers/roadmapController.js";

const router = Router();

router.use(authMiddleware);

router.post("/roadmaps", createRoadmapHandler);
router.get("/roadmaps/active", getActiveRoadmapHandler);
router.get("/roadmaps/:roadmapId/milestones", getMilestonesHandler);

export default router;