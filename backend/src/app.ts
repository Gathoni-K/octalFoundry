import express, { Express } from "express";
import cors from "cors";
import { authMiddleware } from "./middleware/authMiddleware.js";
import { errorHandler } from "./middleware/errorHandler.js";
import healthRouter from "./routes/healthRoute.js";
import roadmapRouter from "./routes/roadmapRoutes.js";
import submissionRouter from "./routes/submissionRoutes.js";
import diagnosisRouter from "./routes/diagnosisRoutes.js";
import timetableRouter from "./routes/timetableRoutes.js";
import syncContentRouter from "./routes/syncContentRoutes.js";
import probeRouter from "./routes/probeRoutes.js";
import paceCheckpointRouter from "./routes/paceCheckpointRoutes.js";
import analyticsRouter from "./routes/analyticsRoutes.js";
import usersRouter from "./routes/users.routes.js";
import calendarRouter from "./routes/calendarRoutes.js";
import resourceRouter from "./routes/resourceRoutes.js";

export function createApp(): Express {
    const app = express();

    app.use(cors({
      origin: "https://octal-foundry-v1.vercel.app", 
      credentials: true,
    }
    ));
    app.use(express.json());

    app.use("/health", healthRouter);

    app.use((req, res, next) =>
      req.method === 'OPTIONS' ? next() : authMiddleware(req, res, next)
    );

    // Protected routers get mounted below this line, e.g.:
    app.use("/api/roadmap", roadmapRouter);
    app.use("/api/submission", submissionRouter);
    app.use("/api/diagnosis", diagnosisRouter);
    app.use("/api/timetable", timetableRouter);
    app.use("/api/sync-content", syncContentRouter);
    app.use("/api/sync-probe", probeRouter);
    app.use("/api/pace-checkpoint", paceCheckpointRouter);
    app.use("/api/analytics", analyticsRouter);
    app.use("/api/users", usersRouter);
    app.use("/api/calendar", calendarRouter);
    app.use("/api/resources", resourceRouter);

    app.use(errorHandler);

    return app;
}