import express from "express";
import {
  createJob,
  getAllJobs,
  getMyCompanyJobs,
  getJobById,
  updateJob,
  deleteJob,
} from "../controllers/job.controller.js";
import { protect, authorize } from "../middlewares/auth.middleware.js";

const router = express.Router();

// Get all active jobs (with search & filter)
router.get("/", protect, getAllJobs);

// Get logged-in company's posted jobs
router.get("/my", protect, authorize("company"), getMyCompanyJobs);

// Get single job details
router.get("/:id", protect, getJobById);

// Create a new job (company only)
router.post("/", protect, authorize("company"), createJob);

// Update own job (company only)
router.put("/:id", protect, authorize("company"), updateJob);

// Delete own job (company only)
router.delete("/:id", protect, authorize("company"), deleteJob);

export default router;
