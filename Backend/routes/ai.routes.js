import express from "express";
import { protect, authorize } from "../middlewares/auth.middleware.js";
import {
  enhanceProfessionalSummary,
  enhanceJobDescription,
  uploadResume,
} from "../controllers/ai.controller.js";

const router = express.Router();

router.post(
  "/enhance-pro-sum",
  protect,
  authorize("candidate"),
  enhanceProfessionalSummary
);

router.post(
  "/enhance-pro-desc",
  protect,
  authorize("candidate"),
  enhanceJobDescription
);

router.post(
  "/enhance-job-desc",
  protect,
  authorize("candidate"),
  enhanceJobDescription
);

router.post(
  "/upload-resume",
  protect,
  authorize("candidate"),
  uploadResume
);

export default router;
