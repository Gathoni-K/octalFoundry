import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";
import { db } from "../db/client.js";
import { resourceDocuments } from "../db/schema/resources/schema.js";
import { eq } from "drizzle-orm";
import { processResourceDocument } from "../features/ai/resources/processResourceDocument.js";

export async function getResourcesHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const userId = req.user!.id;
    try {
        const docs = await db.select()
            .from(resourceDocuments)
            .where(eq(resourceDocuments.userId, userId));
            
        res.status(200).json(docs);
    } catch (err) {
        next(err);
    }
}

export async function uploadResourceHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const userId = req.user!.id;
    const { title, sourceFilePath } = req.body;
    
    try {
        if (!title || !sourceFilePath) {
            res.status(400).json({ error: "title and sourceFilePath are required" });
            return;
        }

        const documentId = await processResourceDocument(userId, title, sourceFilePath);
        
        const [doc] = await db.select()
            .from(resourceDocuments)
            .where(eq(resourceDocuments.id, documentId));

        res.status(201).json(doc);
    } catch (err) {
        next(err);
    }
}
