import { Router } from "express";
import { createRoadmapHandler } from "../controllers/roadmapController.js";

const router = Router();
router.post("/roadmaps", createRoadmapHandler);

export default router;