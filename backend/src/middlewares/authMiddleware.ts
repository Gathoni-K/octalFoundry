import { Request, Response, NextFunction } from 'express';
import { supabase } from '../lib/supabase.js';
import { User } from '@supabase/supabase-js';

export type SupabaseJwtPayload = User;

export const requireSupabaseAuth = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {
    const authHeader = req.headers.authorization;

    if(!authHeader|| !authHeader.startsWith('Bearer ')) {
        res.status(401).json({
            success: false,
            message: 'Missing or invalid authorization header',
        });
        return;
    }

    const token = authHeader.split(' ')[1];

    try {
        const { data: { user }, error } = await supabase.auth.getUser(token);

        if (error || !user) {
            res.status(401).json({
                success: false,
                message: 'Invalid or expired token',
            });
            return;
        }

        req.user = user;
        next();
    }
    catch (error) {
        console.error('Unhandled Auth Error:', error);
        res.status(500).json({ success: false, message: 'Internal server error' });
    }
}