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
import authRouter from "./routes/authRoutes.js";
import calendarRouter from "./routes/calendarRoutes.js";
import resourceRouter from "./routes/resourceRoutes.js";
import aiChatRouter from "./routes/aiChatRoutes.js";
import curriculumRouter from "./routes/curriculumRoutes.js";
import adminRouter from "./routes/adminRoutes.js";

const ALLOWED_ORIGINS = [
  "http://localhost:5173",
  "http://localhost:3000",
  "http://localhost:4173",
  "https://octal-foundry-v1.vercel.app",
];

export function createApp(): Express {
    const app = express();

    app.use(cors({
      origin: (origin, callback) => {
        if (!origin) {
          return callback(null, true);
        }

        const envOrigins = [
          ...(process.env.FRONTEND_URL ? [process.env.FRONTEND_URL] : []),
          ...(process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(",").map(o => o.trim()) : []),
        ];

        if (
          ALLOWED_ORIGINS.includes(origin) ||
          envOrigins.includes(origin) ||
          /^http:\/\/localhost(:\d+)?$/.test(origin) ||
          /^http:\/\/127\.0\.0\.1(:\d+)?$/.test(origin) ||
          /^https:\/\/([a-z0-9-]+-)*octal-foundry.*\.vercel\.app$/.test(origin)
        ) {
          return callback(null, true);
        }

        return callback(new Error(`CORS origin not allowed: ${origin}`));
      },
      credentials: true,
      methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE", "OPTIONS"],
      allowedHeaders: ["Authorization", "Content-Type"],
    }));
    app.use(express.json());

    // Cold start monitoring: measure time on first request if it takes >3000ms
    let isFirstRequest = true;
    app.use((req, res, next) => {
        if (isFirstRequest) {
            isFirstRequest = false;
            const startTime = Date.now();
            res.on("finish", () => {
                const elapsed = Date.now() - startTime;
                if (elapsed > 3000) {
                    console.log(`[Cold Start Alert] First request ${req.method} ${req.originalUrl || req.url} took ${elapsed}ms to respond.`);
                }
            });
        }
        next();
    });

    app.use("/health", healthRouter);
    app.use("/api/health", healthRouter);
    app.use("/api/auth", authRouter);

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
    app.use("/api/probes", probeRouter);
    app.use("/api/pace-checkpoint", paceCheckpointRouter);
    app.use("/api/analytics", analyticsRouter);
    app.use("/api/users", usersRouter);
    app.use("/api/calendar", calendarRouter);
    app.use("/api/resources", resourceRouter);
    app.use("/api/ai", aiChatRouter);
    app.use("/api/curriculum", curriculumRouter);
    app.use("/api/admin", adminRouter);

    app.use(errorHandler);

    return app;
}