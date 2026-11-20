import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { setPaceCheckpointHandler, getPaceCheckpointHandler } from "../controllers/paceCheckpointController.js";

const router = Router();

router.use(authMiddleware);

router.post("/pace-checkpoints", setPaceCheckpointHandler);
router.post("/roadmaps/:roadmapId/pace-checkpoint", setPaceCheckpointHandler);
router.get("/roadmaps/:roadmapId/pace-checkpoint", getPaceCheckpointHandler);

export default router;
