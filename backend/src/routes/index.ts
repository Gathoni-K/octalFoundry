import { Router } from "express";
import usersRoutes from "./users.routes.js";
import timetableRoutes from "./timetable.routes.js";
import debtLogRoutes from "./debt_log.routes.js";
import capstoneRoutes from "./capstone.routes.js";
import sessionMetricsRoutes from "./session_metrics.routes.js";

const router = Router();

router.use("/users", usersRoutes);
router.use("/timetable", timetableRoutes);
router.use("/debt-log", debtLogRoutes);
router.use("/capstone", capstoneRoutes);
router.use("/session-metrics", sessionMetricsRoutes);

export default router;
