import { Router } from "express";
import { getResourcesHandler, uploadResourceHandler } from "../controllers/resourceController.js";

const router = Router();

router.get("/", getResourcesHandler);
router.post("/", uploadResourceHandler);

export default router;
