import { Request, Response, NextFunction } from 'express';
import { AppError } from '../lib/errors.js';

export const errorHandler = (
    error: unknown,
    req: Request,
    res: Response,
    next: NextFunction
) => {

    if(error instanceof AppError) {
        return res.status(error.statusCode).json({ message: error.message });
    }

    console.error("Unhandled error: ", error);
    res.status(500).json({ message: 'Internal server error' });
}
