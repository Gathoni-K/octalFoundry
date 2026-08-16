import { Router } from "express";
import { getTodaysSyncContentHandler } from "../controllers/syncContentController.js";

const syncContentRouter = Router();

syncContentRouter.get("/today", getTodaysSyncContentHandler);

export default syncContentRouter;
