import { Router } from "express";
import { submitSubmissionHandler, abandonProblemAttemptHandler } from "../controllers/submissionsController.js";
import { submissionRateLimit } from "../middlewares/submissionRateLimit.js";

const router = Router();

router.post("/submissions", submissionRateLimit, submitSubmissionHandler);
router.patch("/problem-attempts/:problemAttemptId/abandon", abandonProblemAttemptHandler);

export default router;