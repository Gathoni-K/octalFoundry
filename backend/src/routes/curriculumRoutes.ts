import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import {
    getCurrentUnitsHandler,
    getIndustryRecommendationsHandler,
} from "../controllers/curriculumController.js";

const router = Router();

router.use(authMiddleware);

router.get("/current-units", getCurrentUnitsHandler);
router.post("/industry-recommendations", getIndustryRecommendationsHandler);

export default router;

