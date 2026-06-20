import { Request, Response } from "express";
import * as SessionMetricsService from "../services/session_metrics.services.js";
import { createSessionMetricsSchema } from "../validations/session_metrics.validate.js";
import { z } from "zod";

export const createSessionMetrics = async (req: Request, res: Response): Promise<void> => {
    try {
        const data = createSessionMetricsSchema.parse(req.body);
        const record = await SessionMetricsService.createSessionMetrics(data as any);
        res.status(201).json(record);
    } catch (error) {
        if (error instanceof z.ZodError) {
            res.status(400).json({ error: error.issues });
        } else {
            res.status(500).json({ error: "Internal Server Error" });
        }
    }
};
