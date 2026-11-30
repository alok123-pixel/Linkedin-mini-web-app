import express from "express";
import {
  createResume,
  getMyResumes,
  getResumeById,
  getPublicResumeById,
  updateResume,
  deleteResume,
} from "../controllers/resume.controller.js";
import { protect, authorize } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/my", protect, authorize("candidate"), getMyResumes);
router.get("/public/:id", getPublicResumeById);
router.get("/:id", protect, getResumeById);
router.post("/", protect, authorize("candidate"), createResume);
router.put("/:id", protect, authorize("candidate"), updateResume);
router.delete("/:id", protect, authorize("candidate"), deleteResume);

export default router;
