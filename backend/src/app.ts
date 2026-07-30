import express, { Express } from "express";
import cors from "cors";
import { authMiddleware } from "./middlewares/authMiddleware.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import healthRouter from "./routes/healthRoute.js";
import roadmapRouter from "./routes/roadmapRoutes.js";

export function createApp(): Express {
    const app = express();

    app.use(cors());
    app.use(express.json());

    app.use("/health", healthRouter);

    app.use(authMiddleware);

    // Protected routers get mounted below this line, e.g.:
    app.use("/api/roadmap", roadmapRouter);

    app.use(errorHandler);

    return app;
}