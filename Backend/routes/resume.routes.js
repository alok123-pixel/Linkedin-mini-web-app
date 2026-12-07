import express from "express";
import {
  createResume,
  getAvailableResumeTemplates,
  getMyResumes,
  getResumeById,
  getPublicResumeById,
  updateResume,
  deleteResume,
  sendResumeEmail,
} from "../controllers/resume.controller.js";
import { protect, authorize } from "../middlewares/auth.middleware.js";

const router = express.Router();

router.get("/templates", protect, getAvailableResumeTemplates);
router.get("/my", protect, authorize("candidate"), getMyResumes);
router.get("/public/:id", getPublicResumeById);
router.get("/:id", protect, getResumeById);
router.post("/", protect, authorize("candidate"), createResume);
router.post("/:id/send-email", protect, authorize("candidate"), sendResumeEmail);
router.put("/:id", protect, authorize("candidate"), updateResume);
router.delete("/:id", protect, authorize("candidate"), deleteResume);

export default router;
