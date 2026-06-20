import { Request, Response } from "express";
import * as TimetableService from "../services/timetable.services.js";
import { createTimetableSchema, updateTimetableSchema } from "../validations/timetable.validate.js";
import { z } from "zod";

export const createTimetable = async (req: Request, res: Response): Promise<void> => {
    try {
        const data = createTimetableSchema.parse(req.body);
        const record = await TimetableService.createTimetable(data as any);
        res.status(201).json(record);
    } catch (error) {
        if (error instanceof z.ZodError) {
            res.status(400).json({ error: error.issues });
        } else {
            res.status(500).json({ error: "Internal Server Error" });
        }
    }
};

export const getTimetableById = async (req: Request, res: Response): Promise<void> => {
    try {
        const record = await TimetableService.getTimetableById(req.params.id as string);
        if (!record) { res.status(404).json({ error: "Not Found" }); return; }
        res.status(200).json(record);
    } catch (error) {
        res.status(500).json({ error: "Internal Server Error" });
    }
};

export const getTimetablesByUser = async (req: Request, res: Response): Promise<void> => {
    try {
        const records = await TimetableService.getTimetablesByUser(req.params.userId as string);
        res.status(200).json(records);
    } catch (error) {
        res.status(500).json({ error: "Internal Server Error" });
    }
};

export const updateTimetable = async (req: Request, res: Response): Promise<void> => {
    try {
        const data = updateTimetableSchema.parse(req.body);
        const record = await TimetableService.updateTimetable(req.params.id as string, data as any);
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

export const deleteTimetable = async (req: Request, res: Response): Promise<void> => {
    try {
        const record = await TimetableService.deleteTimetable(req.params.id as string);
        if (!record) { res.status(404).json({ error: "Not Found" }); return; }
        res.status(200).json(record);
    } catch (error) {
        res.status(500).json({ error: "Internal Server Error" });
    }
};
