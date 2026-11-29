import { Request, Response, NextFunction } from 'express';
import * as service from '../services/user.services.js';
import { getStudentWeaknesses } from '../services/studentMastery.service.js';
import { updateUserSchema, createUserSchema, updateCalendarModeSchema } from '../validations/users.validate.js';
import { NotFoundError, ValidationError } from '../lib/errors.js';
import { z } from 'zod';
import { getCurrentCalendarMode } from '../features/calendar/getCurrentCalendarMode.js';
import { isDemoUser } from '../config/demo.js';

const uuidSchema = z.string().uuid();
const emailSchema = z.string().email();

import { AuthenticatedRequest } from '../middleware/authMiddleware.js';

export const getMe = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        let result: Awaited<ReturnType<typeof service.getUserById>>;

        try {
            result = await service.getUserById(userId);
        } catch (error) {
            if (!(error instanceof NotFoundError) || !req.user?.email) {
                throw error;
            }

            const displayName = req.user.email.split('@')[0].slice(0, 100) || 'Student';
            result = await service.createUser({
                id: userId,
                email: req.user.email,
                displayName,
                role: req.user.role,
                calendarMode: await getCurrentCalendarMode(),
            });
        }

        res.setHeader('Cache-Control', 'no-store');
        res.status(200).json({
            ...result,
            hasOnboarded: isDemoUser(result.email) ? false : Boolean(result.hasOnboarded),
        });
    } catch (error) {
        next(error);
    }
}

export const updateMe = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const parsed = z.object({
            displayName: z.string().trim().min(1, 'Display name is required').max(100),
        }).safeParse(req.body);

        if (!parsed.success) {
            throw new ValidationError(parsed.error.issues[0]?.message ?? 'Invalid displayName');
        }

        const updated = await service.updateUser(userId, { displayName: parsed.data.displayName });
        res.status(200).json(updated);
    } catch (error) {
        next(error);
    }
}

export const getMyCalendarMode = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const user = await service.getUserById(req.user!.id);
        const suggestedMode = await getCurrentCalendarMode();
        res.status(200).json({ mode: user.calendarMode, suggestedMode });
    } catch (error) {
        next(error);
    }
};

export const updateMyCalendarMode = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const parsed = updateCalendarModeSchema.safeParse(req.body);
        if (!parsed.success) {
            throw new ValidationError(parsed.error.issues[0].message);
        }

        const user = await service.updateUser(req.user!.id, { calendarMode: parsed.data.mode });
        const suggestedMode = await getCurrentCalendarMode();
        res.status(200).json({ mode: user.calendarMode, suggestedMode });
    } catch (error) {
        next(error);
    }
};

export const getAllUsers = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await service.getAllUsers();
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
    }

export const getUserById = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const parsed = uuidSchema.safeParse(req.params.id);
        if(!parsed.success) {
        throw new ValidationError("Invalid user id.");
        }
        const result = await service.getUserById(parsed.data);
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
}

export const getUserByEmail = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const parsed = emailSchema.safeParse(req.params.email);
        if(!parsed.success) {
        throw new ValidationError("Invalid email address.");
        }
        const result = await service.getUserByEmail(parsed.data);
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
}

export const createUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const parsed = createUserSchema.safeParse(req.body);
        if(!parsed.success) {
        throw new ValidationError(parsed.error.issues[0].message);
        }
        const result = await service.createUser(parsed.data);
        if (!result) {
            return res.status(404).json({ error: "User not found" });
        }
        
        return res.status(200).json(result);
    } catch (error) {
        next(error);
    }
}

export const updateUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const parsedId = uuidSchema.safeParse(req.params.id);
        if(!parsedId.success) {
        throw new ValidationError("Invalid user id.");
        }
        const parsed = updateUserSchema.safeParse(req.body);
        if(!parsed.success) {
        throw new ValidationError(parsed.error.issues[0].message);
        }
        const result = await service.updateUser(parsedId.data, parsed.data);
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
}

export const deleteUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const parsed = uuidSchema.safeParse(req.params.id);
        if(!parsed.success) {
        throw new ValidationError("Invalid user id.");
        }
        await service.deleteUser(parsed.data);
        res.status(204).send();
    } catch (error) {
        next(error);
    }
}

export const markOnboarded = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        if (isDemoUser(req.user?.email)) {
            res.status(200).json({ hasOnboarded: false });
            return;
        }
        const user = await service.updateUser(req.user!.id, { hasOnboarded: true });
        res.status(200).json({ hasOnboarded: Boolean(user.hasOnboarded) });
    } catch (error) {
        next(error);
    }
};

export const getMyWeaknesses = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const weaknesses = await getStudentWeaknesses(userId);
        res.status(200).json({ weaknesses });
    } catch (error) {
        next(error);
    }
};