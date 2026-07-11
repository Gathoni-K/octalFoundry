import { Router } from "express";
import * as DebtLogController from "../controllers/debt_log.controller.js";

const router = Router();

router.post("/skipped", DebtLogController.handleSkippedSession);
router.post("/completed", DebtLogController.handleCompletedSession);

export default router;
