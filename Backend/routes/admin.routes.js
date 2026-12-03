import express from "express";
import { protect, authorize } from "../middlewares/auth.middleware.js";
import {
  getAdminStats,
  getAdminUsers,
  updateUserStatus,
  getAdminPosts,
  updatePostStatus,
  deleteAdminPost,
  getAdminJobs,
  updateJobStatus,
  deleteAdminJob,
  getAuditLogs,
} from "../controllers/admin.controller.js";

const router = express.Router();

router.use(protect, authorize("admin"));

router.get("/stats", getAdminStats);

router.get("/users", getAdminUsers);
router.patch("/users/:id/status", updateUserStatus);

router.get("/posts", getAdminPosts);
router.patch("/posts/:id/status", updatePostStatus);
router.delete("/posts/:id", deleteAdminPost);

router.get("/jobs", getAdminJobs);
router.patch("/jobs/:id/status", updateJobStatus);
router.delete("/jobs/:id", deleteAdminJob);

router.get("/audit-logs", getAuditLogs);

export default router;
