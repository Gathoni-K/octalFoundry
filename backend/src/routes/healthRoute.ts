import { Router, Request, Response } from "express";

const router = Router();

router.get("/", (_req: Request, res: Response) => {
    res.status(200).json({
        status: "ok",
        timestamp: new Date().toISOString(),
        minClientVersion: process.env.MIN_CLIENT_VERSION || "0.0.0",
    });
});

export default router;