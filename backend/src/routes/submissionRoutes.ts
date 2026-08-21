import { Router } from "express";
import { submitSubmissionHandler, abandonProblemAttemptHandler } from "../controllers/submissionsController.js";
import { submissionRateLimit } from "../middleware/submissionRateLimit.js";
import { confirmMathSubmissionStepHandler } from "../controllers/mathSubmissionController.js";

const router = Router();

router.post("/submissions", submissionRateLimit, submitSubmissionHandler);
router.patch("/problem-attempts/:problemAttemptId/abandon", abandonProblemAttemptHandler);

router.patch("/math-submission-steps/:stepId/confirm", confirmMathSubmissionStepHandler);

export default router;