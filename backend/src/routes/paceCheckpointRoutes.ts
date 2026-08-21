import { Router } from "express";
import { setPaceCheckpointHandler, getPaceCheckpointHandler } from "../controllers/paceCheckpointController.js";

const router = Router();

router.post("/pace-checkpoints", setPaceCheckpointHandler);
router.get("/roadmaps/:roadmapId/pace-checkpoint", getPaceCheckpointHandler);

export default router;