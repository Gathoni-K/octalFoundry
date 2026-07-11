import { Request, Response, NextFunction } from 'express';


export const requireRole = (...roles: string[]) => {
    return (req: Request, res: Response, next: NextFunction): void => {
        if (!req.user) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
        }

        if (!roles.includes(req.user.role)) {
        res.status(403).json({
            success: false,
            message: 'Forbidden: You do not have permission to perform this action',
        });
        return;
        }

        next();
    };
    };

export const requireOwnerOrRole = (...roles: string[]) => {
    return (req: Request, res: Response, next: NextFunction): void => {
        if (!req.user) {
        res.status(401).json({ success: false, message: 'Unauthorized' });
        return;
        }

        const isOwner = req.params.id === req.user.id;
        const hasRole = roles.includes(req.user.role);

        if (!isOwner && !hasRole) {
        res.status(403).json({
            success: false,
            message: 'Forbidden: You do not have permission to perform this action',
        });
        return;
        }

        next();
    };
};