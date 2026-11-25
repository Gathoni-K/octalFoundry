import { Router } from "express";
import { authMiddleware } from "../middleware/authMiddleware.js";
import { submitSubmissionHandler, abandonProblemAttemptHandler } from "../controllers/submissionsController.js";
import { submissionRateLimit } from "../middleware/submissionRateLimit.js";
import { confirmMathSubmissionStepHandler } from "../controllers/mathSubmissionController.js";
import { trackActivity } from "../middleware/trackActivity.js";

const router = Router();

router.use(authMiddleware);

router.post("/submissions", submissionRateLimit, trackActivity("submit_work"), submitSubmissionHandler);
router.patch("/problem-attempts/:problemAttemptId/abandon", abandonProblemAttemptHandler);
router.patch("/math-submission-steps/:stepId/confirm", confirmMathSubmissionStepHandler);

export default router;