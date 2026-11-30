import express from "express";
import {
  applyToJob,
  getMyApplications,
  getJobApplications,
  updateApplicationStatus,
} from "../controllers/application.controller.js";
import { protect, authorize } from "../middlewares/auth.middleware.js";

const router = express.Router();

// Candidate: view own applications
router.get("/my", protect, authorize("candidate"), getMyApplications);

// Candidate: apply to a job
router.post("/jobs/:jobId", protect, authorize("candidate"), applyToJob);

// Company: view applications for a specific job
router.get("/jobs/:jobId", protect, authorize("company"), getJobApplications);

// Company: update application status
router.patch(
  "/:id/status",
  protect,
  authorize("company"),
  updateApplicationStatus
);

export default router;
