import { Router } from "express";
import { getResourcesHandler, uploadResourceHandler, getResourceSignedUrlHandler } from "../controllers/resourceController.js";

const router = Router();

router.get("/", getResourcesHandler);
router.post("/", uploadResourceHandler);
router.get("/:id/url", getResourceSignedUrlHandler);

export default router;
