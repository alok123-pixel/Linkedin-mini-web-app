import mongoose from "mongoose";
import User from "../models/user.model.js";
import Post from "../models/post.model.js";
import Like from "../models/like.model.js";
import Comment from "../models/comment.model.js";
import SavedPost from "../models/savedPost.model.js";
import Job from "../models/job/job.model.js";
import Application from "../models/application/application.model.js";
import Resume from "../models/resume/resume.model.js";
import AuditLog from "../models/audit/audit.model.js";
import CompanyProfile from "../models/companyprofile.model.js";

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

async function recordAuditLog({
  actor,
  action,
  targetType,
  targetId,
  reason = "",
  metadata = {},
}) {
  try {
    await AuditLog.create({
      actor,
      action,
      targetType,
      targetId,
      reason: reason ? String(reason).trim() : "",
      metadata,
    });
  } catch (error) {
    console.error("Failed to record audit log:", error.message);
  }
}

// PLATFORM OVERVIEW STATS
export const getAdminStats = async (req, res, next) => {
  try {
    const [
      totalUsers,
      candidatesCount,
      companiesCount,
      restrictedUsers,
      totalPosts,
      restrictedPosts,
      totalJobs,
      activeJobs,
      restrictedJobs,
      totalApplications,
      totalResumes,
      totalAuditLogs,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "candidate" }),
      User.countDocuments({ role: "company" }),
      User.countDocuments({ status: "restricted" }),
      Post.countDocuments(),
      Post.countDocuments({ status: "restricted" }),
      Job.countDocuments(),
      Job.countDocuments({ status: "active" }),
      Job.countDocuments({ status: "restricted" }),
      Application.countDocuments(),
      Resume.countDocuments(),
      AuditLog.countDocuments(),
    ]);

    return res.status(200).json({
      success: true,
      stats: {
        users: {
          total: totalUsers,
          candidates: candidatesCount,
          companies: companiesCount,
          restricted: restrictedUsers,
        },
        posts: {
          total: totalPosts,
          active: totalPosts - restrictedPosts,
          restricted: restrictedPosts,
        },
        jobs: {
          total: totalJobs,
          active: activeJobs,
          restricted: restrictedJobs,
        },
        applications: totalApplications,
        resumes: totalResumes,
        auditLogs: totalAuditLogs,
      },
    });
  } catch (error) {
    next(error);
  }
};

// LIST USERS WITH SEARCH & FILTERS
export const getAdminUsers = async (req, res, next) => {
  try {
    const filter = {};
    const search = String(req.query.search || "").trim();
    const role = String(req.query.role || "").trim();
    const status = String(req.query.status || "").trim();

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ name: regex }, { email: regex }];
    }
    if (["candidate", "company", "admin"].includes(role)) {
      filter.role = role;
    }
    if (["active", "restricted"].includes(status)) {
      filter.status = status;
    }

    const users = await User.find(filter)
      .select("-password -refreshTokenHash")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return res.status(200).json({
      success: true,
      users,
    });
  } catch (error) {
    next(error);
  }
};

// RESTRICT OR ACTIVATE A USER
export const updateUserStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, reason = "" } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    if (!["active", "restricted"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be 'active' or 'restricted'",
      });
    }

    if (id === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot change your own admin status",
      });
    }

    const targetUser = await User.findById(id).select("-password");
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const previousStatus = targetUser.status;
    targetUser.status = status;
    if (status === "restricted") {
      targetUser.refreshTokenHash = undefined;
    }
    await targetUser.save();

    await recordAuditLog({
      actor: req.user._id,
      action: status === "restricted" ? "USER_RESTRICTED" : "USER_ACTIVATED",
      targetType: "user",
      targetId: targetUser._id,
      reason,
      metadata: {
        email: targetUser.email,
        role: targetUser.role,
        previousStatus,
        newStatus: status,
      },
    });

    return res.status(200).json({
      success: true,
      message:
        status === "restricted"
          ? "User restricted successfully"
          : "User activated successfully",
      user: {
        _id: targetUser._id,
        name: targetUser.name,
        email: targetUser.email,
        role: targetUser.role,
        status: targetUser.status,
      },
    });
  } catch (error) {
    next(error);
  }
};

// LIST POSTS FOR MODERATION
export const getAdminPosts = async (req, res, next) => {
  try {
    const filter = {};
    const search = String(req.query.search || "").trim();
    const status = String(req.query.status || "").trim();

    if (search) {
      filter.content = new RegExp(escapeRegex(search), "i");
    }
    if (["active", "restricted"].includes(status)) {
      filter.status = status;
    }

    const posts = await Post.find(filter)
      .populate("author", "name email role")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return res.status(200).json({
      success: true,
      posts,
    });
  } catch (error) {
    next(error);
  }
};

// RESTRICT OR ACTIVATE A POST
export const updatePostStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, reason = "" } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID",
      });
    }

    if (!["active", "restricted"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be 'active' or 'restricted'",
      });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    const previousStatus = post.status;
    post.status = status;
    await post.save();

    await recordAuditLog({
      actor: req.user._id,
      action: status === "restricted" ? "POST_RESTRICTED" : "POST_ACTIVATED",
      targetType: "post",
      targetId: post._id,
      reason,
      metadata: {
        authorId: post.author,
        previousStatus,
        newStatus: status,
      },
    });

    return res.status(200).json({
      success: true,
      message:
        status === "restricted"
          ? "Post hidden (restricted)"
          : "Post restored to active",
      post,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE A POST PERMANENTLY
export const deleteAdminPost = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason = "" } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid post ID",
      });
    }

    const post = await Post.findById(id);
    if (!post) {
      return res.status(404).json({
        success: false,
        message: "Post not found",
      });
    }

    await Promise.all([
      Like.deleteMany({ post: id }),
      Comment.deleteMany({ post: id }),
      SavedPost.deleteMany({ post: id }),
      post.deleteOne(),
    ]);

    await recordAuditLog({
      actor: req.user._id,
      action: "POST_DELETED",
      targetType: "post",
      targetId: id,
      reason,
      metadata: {
        authorId: post.author,
        snippet: post.content?.slice(0, 120) || "",
      },
    });

    return res.status(200).json({
      success: true,
      message: "Post permanently deleted",
    });
  } catch (error) {
    next(error);
  }
};

// LIST JOBS FOR MODERATION
export const getAdminJobs = async (req, res, next) => {
  try {
    const filter = {};
    const search = String(req.query.search || "").trim();
    const status = String(req.query.status || "").trim();

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      filter.$or = [{ title: regex }, { location: regex }];
    }
    if (["draft", "active", "closed", "restricted"].includes(status)) {
      filter.status = status;
    }

    const jobs = await Job.find(filter)
      .populate("company", "name email")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const companyIds = [
      ...new Set(jobs.map((j) => j.company?._id?.toString()).filter(Boolean)),
    ];
    const companyProfiles = companyIds.length
      ? await CompanyProfile.find({ user: { $in: companyIds } })
          .select("user companyName logo")
          .lean()
      : [];
    const companyMap = new Map(
      companyProfiles.map((cp) => [cp.user.toString(), cp])
    );

    const enrichedJobs = jobs.map((job) => ({
      ...job,
      companyProfile: job.company?._id
        ? companyMap.get(job.company._id.toString()) || null
        : null,
    }));

    return res.status(200).json({
      success: true,
      jobs: enrichedJobs,
    });
  } catch (error) {
    next(error);
  }
};

// RESTRICT OR ACTIVATE A JOB
export const updateJobStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status, reason = "" } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID",
      });
    }

    if (!["active", "restricted", "closed"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be 'active', 'closed', or 'restricted'",
      });
    }

    const job = await Job.findById(id);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found",
      });
    }

    const previousStatus = job.status;
    job.status = status;
    await job.save();

    await recordAuditLog({
      actor: req.user._id,
      action:
        status === "restricted"
          ? "JOB_RESTRICTED"
          : status === "closed"
            ? "JOB_CLOSED"
            : "JOB_ACTIVATED",
      targetType: "job",
      targetId: job._id,
      reason,
      metadata: {
        title: job.title,
        companyId: job.company,
        previousStatus,
        newStatus: status,
      },
    });

    return res.status(200).json({
      success: true,
      message: `Job marked as ${status}`,
      job,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE A JOB PERMANENTLY
export const deleteAdminJob = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { reason = "" } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID",
      });
    }

    const job = await Job.findById(id);
    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found",
      });
    }

    await Promise.all([
      Application.deleteMany({ job: id }),
      job.deleteOne(),
    ]);

    await recordAuditLog({
      actor: req.user._id,
      action: "JOB_DELETED",
      targetType: "job",
      targetId: id,
      reason,
      metadata: {
        title: job.title,
        companyId: job.company,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Job permanently deleted",
    });
  } catch (error) {
    next(error);
  }
};

// GET AUDIT LOGS
export const getAuditLogs = async (req, res, next) => {
  try {
    const filter = {};
    const targetType = String(req.query.targetType || "").trim();

    if (["user", "post", "job", "resume"].includes(targetType)) {
      filter.targetType = targetType;
    }

    const logs = await AuditLog.find(filter)
      .populate("actor", "name email role")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return res.status(200).json({
      success: true,
      logs,
    });
  } catch (error) {
    next(error);
  }
};
