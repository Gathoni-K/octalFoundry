import { Response, NextFunction } from "express";
import { AuthenticatedRequest } from "../middleware/authMiddleware.js";
import { db } from "../db/client.js";
import { resourceDocuments } from "../db/schema/resources/schema.js";
import { eq, and, lt } from "drizzle-orm";
import { processResourceDocument } from "../features/ai/resources/processResourceDocument.js";
import { getResourceErrorMessage } from "../features/ai/resources/resourceErrors.js";
import { supabaseAdmin } from "../lib/supabaseAdmin.js";

const SIGNED_URL_EXPIRY_SECONDS = 60;
const PROCESSING_TIMEOUT_MS = 10 * 60 * 1000;

export async function getResourcesHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const userId = req.user!.id;
    try {
        const timeoutCutoff = new Date(Date.now() - PROCESSING_TIMEOUT_MS);
        await db.update(resourceDocuments)
            .set({
                status: "failed",
                errorCode: "PROCESSING_TIMEOUT",
                errorMessage: getResourceErrorMessage("PROCESSING_TIMEOUT"),
            })
            .where(
                and(
                    eq(resourceDocuments.userId, userId),
                    eq(resourceDocuments.status, "processing"),
                    lt(resourceDocuments.createdAt, timeoutCutoff)
                )
            );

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

export async function getResourceSignedUrlHandler(
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
): Promise<void> {
    const userId = req.user!.id;
    const rawId = req.params.id;
    const id = Array.isArray(rawId) ? rawId[0] : rawId;

    if (!id) {
        res.status(400).json({ error: "Resource id is required" });
        return;
    }

    try {
        const [doc] = await db.select({
            userId: resourceDocuments.userId,
            sourceFilePath: resourceDocuments.sourceFilePath,
        })
            .from(resourceDocuments)
            .where(eq(resourceDocuments.id, id));

        if (!doc) {
            res.status(404).json({ error: "Resource not found" });
            return;
        }
        if (doc.userId !== userId) {
            res.status(403).json({ error: "You do not have access to this resource" });
            return;
        }

        const { data, error } = await supabaseAdmin.storage
            .from("resource-documents")
            .createSignedUrl(doc.sourceFilePath, SIGNED_URL_EXPIRY_SECONDS);

        if (error || !data) {
            res.status(500).json({ error: "Could not generate a link for this file. Please try again." });
            return;
        }

        res.status(200).json({ signedUrl: data.signedUrl, expiresIn: SIGNED_URL_EXPIRY_SECONDS });
    } catch (err) {
        next(err);
    }
}
