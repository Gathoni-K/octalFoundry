import { Router } from "express";
import * as CapstoneController from "../controllers/capstone.controller.js";

const router = Router();

router.post("/", CapstoneController.createCapstone);
router.get("/:id", CapstoneController.getCapstoneById);
router.get("/user/:userId", CapstoneController.getCapstoneByUserId);
router.post("/freeze", CapstoneController.freezeCapstone);
router.post("/unfreeze", CapstoneController.unfreezeCapstone);

export default router;
