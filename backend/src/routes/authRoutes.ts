import { Router, Request, Response, NextFunction } from "express";
import { supabaseAdmin } from "../lib/supabaseAdmin.js";
import { AppError } from "../middleware/errorHandler.js";

const router = Router();
const DEMO_EMAIL = "mureithir89@gmail.com";

router.post("/demo-login", async (_req: Request, res: Response, next: NextFunction) => {
    try {
        const { data, error } = await supabaseAdmin.auth.admin.generateLink({
            type: "magiclink",
            email: DEMO_EMAIL,
        });

        if (error || !data?.properties?.hashed_token) {
            throw new AppError("Demo account is currently unavailable.", 503, "DEMO_LOGIN_FAILED");
        }

        res.status(200).json({
            email: DEMO_EMAIL,
            token_hash: data.properties.hashed_token,
        });
    } catch (err) {
        next(err);
    }
});

export default router;
