import { Request, Response } from "express";
import * as DebtLogService from "../services/debt_log.services.js";
import { processSkippedSessionSchema, processCompletedSessionSchema } from "../validations/debt_log.validate.js";
import { z } from "zod";

export const handleSkippedSession = async (req: Request, res: Response): Promise<void> => {
    try {
        const data = processSkippedSessionSchema.parse(req.body);
        const record = await DebtLogService.processSkippedSession(data.user_id, data.session_id, data.is_holiday_mode);
        res.status(200).json(record || { message: "No action taken" });
    } catch (error) {
        if (error instanceof z.ZodError) {
            res.status(400).json({ error: error.issues });
        } else {
            res.status(500).json({ error: "Internal Server Error" });
        }
    }
};

export const handleCompletedSession = async (req: Request, res: Response): Promise<void> => {
    try {
        const data = processCompletedSessionSchema.parse(req.body);
        const record = await DebtLogService.processCompletedSession(data.user_id, req.body.session_id);
        res.status(200).json(record || { message: "No action taken" });
    } catch (error) {
        if (error instanceof z.ZodError) {
            res.status(400).json({ error: error.issues });
        } else {
            res.status(500).json({ error: "Internal Server Error" });
        }
    }
};
