import { Request, Response, NextFunction } from 'express';
import * as service from '../services/user.services.js';
import { updateUserSchema, createUserSchema } from '../validations/users.validate.js';
import { ValidationError } from '../lib/errors.js';
import { z } from 'zod';

const uuidSchema = z.string().uuid();
const emailSchema = z.string().email();

import { AuthenticatedRequest } from '../middleware/authMiddleware.js';

export const getMe = async (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const result = await service.getUserById(userId);
        res.status(200).json(result);
    } catch (error) {
        next(error);
    }
}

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