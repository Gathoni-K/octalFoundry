import { Request, Response } from "express";
import * as CapstoneService from "../services/capstone.services.js";
import { createCapstoneSchema, freezeCapstoneSchema, unfreezeCapstoneSchema } from "../validations/capstone.validate.js";
import { z } from "zod";

export const getCapstoneById = async (req: Request, res: Response): Promise<void> => {
    try {
        const record = await CapstoneService.getCapstoneById(req.params.id as string);
        if (!record) { res.status(404).json({ error: "Not Found" }); return; }
        res.status(200).json(record);
    } catch (error) {
        res.status(500).json({ error: "Internal Server Error" });
    }
};

export const getCapstoneByUserId = async (req: Request, res: Response): Promise<void> => {
    try {
        const record = await CapstoneService.getCapstoneByUserId(req.params.userId as string);
        if (!record) { res.status(404).json({ error: "Not Found" }); return; }
        res.status(200).json(record);
    } catch (error) {
        res.status(500).json({ error: "Internal Server Error" });
    }
};

export const createCapstone = async (req: Request, res: Response): Promise<void> => {
    try {
        const data = createCapstoneSchema.parse(req.body);
        const record = await CapstoneService.createCapstone(data as any);
        res.status(201).json(record);
    } catch (error) {
        if (error instanceof z.ZodError) {
            res.status(400).json({ error: error.issues });
        } else {
            res.status(500).json({ error: "Internal Server Error" });
        }
    }
};

export const freezeCapstone = async (req: Request, res: Response): Promise<void> => {
    try {
        const data = freezeCapstoneSchema.parse(req.body);
        const record = await CapstoneService.freezeCapstone(data.user_id, data.debt_log_id, data.freeze_reason);
        if (!record) { res.status(404).json({ error: "Not Found" }); return; }
        res.status(200).json(record);
    } catch (error) {
        if (error instanceof z.ZodError) {
            res.status(400).json({ error: error.issues });
        } else {
            res.status(500).json({ error: "Internal Server Error" });
        }
    }
};

export const unfreezeCapstone = async (req: Request, res: Response): Promise<void> => {
    try {
        const data = unfreezeCapstoneSchema.parse(req.body);
        const record = await CapstoneService.unfreezeCapstone(data.user_id, data.makeup_session_id);
        if (!record) { res.status(404).json({ error: "Not Found" }); return; }
        res.status(200).json(record);
    } catch (error) {
        if (error instanceof z.ZodError) {
            res.status(400).json({ error: error.issues });
        } else {
            res.status(500).json({ error: "Internal Server Error" });
        }
    }
};
