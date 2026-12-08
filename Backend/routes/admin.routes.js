import express from "express";
import { protect, authorize } from "../middlewares/auth.middleware.js";
import {
  getAdminStats,
  getAdminAnalytics,
  getAdminUsers,
  updateUserStatus,
  getAdminPosts,
  updatePostStatus,
  deleteAdminPost,
  getAdminJobs,
  updateJobStatus,
  deleteAdminJob,
  getAuditLogs,
  getAdminResumeTemplates,
  createAdminResumeTemplate,
  updateAdminResumeTemplate,
  deleteAdminResumeTemplate,
  getAdminApplications,
  getAdminConnections,
  getAdminResumes,
  getAdminCompanies,
  toggleCompanyVerification,
} from "../controllers/admin.controller.js";

const router = express.Router();

router.use(protect, authorize("admin"));

router.get("/stats", getAdminStats);
router.get("/analytics", getAdminAnalytics);

router.get("/users", getAdminUsers);
router.patch("/users/:id/status", updateUserStatus);

router.get("/posts", getAdminPosts);
router.patch("/posts/:id/status", updatePostStatus);
router.delete("/posts/:id", deleteAdminPost);

router.get("/jobs", getAdminJobs);
router.patch("/jobs/:id/status", updateJobStatus);
router.delete("/jobs/:id", deleteAdminJob);

router.get("/audit-logs", getAuditLogs);
router.get("/applications", getAdminApplications);
router.get("/connections", getAdminConnections);
router.get("/resumes", getAdminResumes);

router.get("/companies", getAdminCompanies);
router.patch("/companies/:id/verify", toggleCompanyVerification);

router.get("/resume-templates", getAdminResumeTemplates);
router.post("/resume-templates", createAdminResumeTemplate);
router.patch("/resume-templates/:id", updateAdminResumeTemplate);
router.delete("/resume-templates/:id", deleteAdminResumeTemplate);

export default router;
