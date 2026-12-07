import mongoose from "mongoose";
import User from "../models/user.model.js";
import Post from "../models/post.model.js";
import Like from "../models/like.model.js";
import Comment from "../models/comment.model.js";
import SavedPost from "../models/savedPost.model.js";
import Job from "../models/job/job.model.js";
import Application from "../models/application/application.model.js";
import Resume from "../models/resume/resume.model.js";
import ResumeTemplate from "../models/resume/resumeTemplate.model.js";
import AuditLog from "../models/audit/audit.model.js";
import CompanyProfile from "../models/companyprofile.model.js";
import Connection from "../models/connection.model.js";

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
      totalTemplates,
      activeTemplates,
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
      ResumeTemplate.countDocuments(),
      ResumeTemplate.countDocuments({ isActive: true }),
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
        templates: {
          total: totalTemplates,
          active: activeTemplates,
        },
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

const VALID_LAYOUT_TYPES = ["classic", "modern", "minimal-image", "minimal"];

function toSlug(value = "") {
  return String(value)
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

// LIST ALL RESUME TEMPLATES FOR ADMIN
export const getAdminResumeTemplates = async (req, res, next) => {
  try {
    const templates = await ResumeTemplate.find()
      .sort({ createdAt: 1 })
      .lean();

    return res.status(200).json({
      success: true,
      templates,
    });
  } catch (error) {
    next(error);
  }
};

// CREATE RESUME TEMPLATE (Admin only)
export const createAdminResumeTemplate = async (req, res, next) => {
  try {
    const name = String(req.body.name || "").trim();
    const description = String(req.body.description || "").trim();
    const layoutType = String(req.body.layoutType || "classic").trim();
    const defaultAccentColor = String(
      req.body.defaultAccentColor || "#3B82F6"
    ).trim();
    const isActive =
      req.body.isActive !== undefined ? Boolean(req.body.isActive) : true;

    if (!name) {
      return res.status(400).json({
        success: false,
        message: "Template name is required",
      });
    }

    if (!VALID_LAYOUT_TYPES.includes(layoutType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid template layout type",
      });
    }

    const baseSlug = toSlug(req.body.slug || name);
    if (!baseSlug) {
      return res.status(400).json({
        success: false,
        message: "Template name must contain alphanumeric characters",
      });
    }

    let slug = baseSlug;
    let suffix = 1;
    while (await ResumeTemplate.exists({ slug })) {
      slug = `${baseSlug}-${suffix++}`;
    }

    const template = await ResumeTemplate.create({
      slug,
      name,
      description,
      layoutType,
      defaultAccentColor,
      isActive,
      createdBy: req.user._id,
    });

    await recordAuditLog({
      actor: req.user._id,
      action: "RESUME_TEMPLATE_CREATED",
      targetType: "resume",
      targetId: template._id,
      metadata: {
        slug: template.slug,
        name: template.name,
        layoutType: template.layoutType,
        isActive: template.isActive,
      },
    });

    return res.status(201).json({
      success: true,
      message: "Resume template created",
      template,
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE / TOGGLE RESUME TEMPLATE (Admin only)
export const updateAdminResumeTemplate = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid template ID",
      });
    }

    const template = await ResumeTemplate.findById(id);
    if (!template) {
      return res.status(404).json({
        success: false,
        message: "Resume template not found",
      });
    }

    if (req.body.name !== undefined) {
      const nextName = String(req.body.name).trim();
      if (!nextName) {
        return res.status(400).json({
          success: false,
          message: "Template name cannot be empty",
        });
      }
      template.name = nextName;
    }

    if (req.body.description !== undefined) {
      template.description = String(req.body.description).trim();
    }

    if (req.body.layoutType !== undefined) {
      const nextLayout = String(req.body.layoutType).trim();
      if (!VALID_LAYOUT_TYPES.includes(nextLayout)) {
        return res.status(400).json({
          success: false,
          message: "Invalid template layout type",
        });
      }
      template.layoutType = nextLayout;
    }

    if (req.body.defaultAccentColor !== undefined) {
      template.defaultAccentColor =
        String(req.body.defaultAccentColor).trim() || "#3B82F6";
    }

    if (req.body.isActive !== undefined) {
      template.isActive = Boolean(req.body.isActive);
    }

    await template.save();

    // Keep resumes using this template synced with its layout
    await Resume.updateMany(
      { template: template.slug },
      { $set: { templateLayout: template.layoutType } }
    );

    await recordAuditLog({
      actor: req.user._id,
      action: "RESUME_TEMPLATE_UPDATED",
      targetType: "resume",
      targetId: template._id,
      metadata: {
        slug: template.slug,
        name: template.name,
        layoutType: template.layoutType,
        isActive: template.isActive,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Resume template updated",
      template,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE RESUME TEMPLATE (Admin only)
export const deleteAdminResumeTemplate = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid template ID",
      });
    }

    const template = await ResumeTemplate.findByIdAndDelete(id);
    if (!template) {
      return res.status(404).json({
        success: false,
        message: "Resume template not found",
      });
    }

    await recordAuditLog({
      actor: req.user._id,
      action: "RESUME_TEMPLATE_DELETED",
      targetType: "resume",
      targetId: id,
      metadata: {
        slug: template.slug,
        name: template.name,
      },
    });

    return res.status(200).json({
      success: true,
      message: "Resume template deleted",
    });
  } catch (error) {
    next(error);
  }
};

// LIVE ANALYTICS & CHART DATA FOR ADMIN HOME
export const getAdminAnalytics = async (req, res, next) => {
  try {
    const now = new Date();
    const startDate = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 6)
    );

    const dayBuckets = [];
    const bucketMap = new Map();

    for (let i = 0; i < 7; i += 1) {
      const d = new Date(startDate);
      d.setUTCDate(startDate.getUTCDate() + i);
      const isoDate = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      });
      const entry = {
        date: isoDate,
        label,
        users: 0,
        posts: 0,
        jobs: 0,
        applications: 0,
      };
      dayBuckets.push(entry);
      bucketMap.set(isoDate, entry);
    }

    const groupByDay = (Model) =>
      Model.aggregate([
        { $match: { createdAt: { $gte: startDate } } },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$createdAt" },
            },
            count: { $sum: 1 },
          },
        },
      ]);

    const [
      totalUsers,
      candidatesCount,
      companiesCount,
      restrictedUsers,
      totalPosts,
      restrictedPosts,
      totalJobs,
      activeJobs,
      totalApplications,
      acceptedConnections,
      totalResumes,
      activeTemplates,
      dailyUsers,
      dailyPosts,
      dailyJobs,
      dailyApplications,
      usersByRoleRaw,
      applicationsByStatusRaw,
      jobsByTypeRaw,
      templateUsageRaw,
      recentUsers,
      recentApplications,
      recentAuditLogs,
    ] = await Promise.all([
      User.countDocuments(),
      User.countDocuments({ role: "candidate" }),
      User.countDocuments({ role: "company" }),
      User.countDocuments({ status: "restricted" }),
      Post.countDocuments(),
      Post.countDocuments({ status: "restricted" }),
      Job.countDocuments(),
      Job.countDocuments({ status: "active" }),
      Application.countDocuments(),
      Connection.countDocuments({ status: "accepted" }),
      Resume.countDocuments(),
      ResumeTemplate.countDocuments({ isActive: true }),
      groupByDay(User),
      groupByDay(Post),
      groupByDay(Job),
      groupByDay(Application),
      User.aggregate([{ $group: { _id: "$role", count: { $sum: 1 } } }]),
      Application.aggregate([
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Job.aggregate([
        { $group: { _id: "$employmentType", count: { $sum: 1 } } },
      ]),
      Resume.aggregate([
        { $group: { _id: "$template", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      User.find()
        .select("name email role status createdAt")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Application.find()
        .populate("candidate", "name")
        .populate("job", "title")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      AuditLog.find()
        .populate("actor", "name")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    dailyUsers.forEach((row) => {
      const bucket = bucketMap.get(row._id);
      if (bucket) bucket.users = row.count;
    });
    dailyPosts.forEach((row) => {
      const bucket = bucketMap.get(row._id);
      if (bucket) bucket.posts = row.count;
    });
    dailyJobs.forEach((row) => {
      const bucket = bucketMap.get(row._id);
      if (bucket) bucket.jobs = row.count;
    });
    dailyApplications.forEach((row) => {
      const bucket = bucketMap.get(row._id);
      if (bucket) bucket.applications = row.count;
    });

    const roleCountMap = new Map(
      usersByRoleRaw.map((item) => [item._id, item.count])
    );
    const usersByRole = [
      {
        name: "Candidates",
        value: roleCountMap.get("candidate") || 0,
        color: "#2563EB",
      },
      {
        name: "Companies",
        value: roleCountMap.get("company") || 0,
        color: "#4F46E5",
      },
      {
        name: "Admins",
        value: roleCountMap.get("admin") || 0,
        color: "#0F172A",
      },
    ];

    const appStatusMap = new Map(
      applicationsByStatusRaw.map((item) => [item._id, item.count])
    );
    const applicationsByStatus = [
      { status: "Pending", count: appStatusMap.get("pending") || 0 },
      { status: "Reviewed", count: appStatusMap.get("reviewed") || 0 },
      { status: "Shortlisted", count: appStatusMap.get("shortlisted") || 0 },
      { status: "Accepted", count: appStatusMap.get("accepted") || 0 },
      { status: "Rejected", count: appStatusMap.get("rejected") || 0 },
    ];

    const jobTypeMap = new Map(
      jobsByTypeRaw.map((item) => [item._id, item.count])
    );
    const jobsByType = [
      { type: "Full-time", count: jobTypeMap.get("full-time") || 0 },
      { type: "Part-time", count: jobTypeMap.get("part-time") || 0 },
      { type: "Internship", count: jobTypeMap.get("internship") || 0 },
      { type: "Contract", count: jobTypeMap.get("contract") || 0 },
    ];

    const templateUsage = templateUsageRaw.map((item) => ({
      template: item._id || "unknown",
      count: item.count,
    }));

    return res.status(200).json({
      success: true,
      generatedAt: new Date().toISOString(),
      summary: {
        totalUsers,
        candidatesCount,
        companiesCount,
        restrictedUsers,
        activePosts: totalPosts - restrictedPosts,
        totalPosts,
        activeJobs,
        totalJobs,
        totalApplications,
        acceptedConnections,
        totalResumes,
        activeTemplates,
      },
      dailyActivity: dayBuckets,
      usersByRole,
      applicationsByStatus,
      jobsByType,
      templateUsage,
      recentUsers,
      recentApplications,
      recentAuditLogs,
    });
  } catch (error) {
    next(error);
  }
};

// LIST JOB APPLICATIONS FOR ADMIN
export const getAdminApplications = async (req, res, next) => {
  try {
    const filter = {};
    const status = String(req.query.status || "").trim();
    if (
      ["pending", "reviewed", "shortlisted", "rejected", "accepted"].includes(
        status
      )
    ) {
      filter.status = status;
    }

    const applications = await Application.find(filter)
      .populate("candidate", "name email")
      .populate({
        path: "job",
        select: "title location employmentType company",
        populate: { path: "company", select: "name" },
      })
      .populate("resume", "title")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    return res.status(200).json({
      success: true,
      applications,
    });
  } catch (error) {
    next(error);
  }
};

// LIST CONNECTIONS FOR ADMIN
export const getAdminConnections = async (req, res, next) => {
  try {
    const filter = {};
    const status = String(req.query.status || "").trim();
    if (["accepted", "pending", "rejected"].includes(status)) {
      filter.status = status;
    }

    const connections = await Connection.find(filter)
      .populate("requester", "name email role")
      .populate("recipient", "name email role")
      .sort({ updatedAt: -1 })
      .limit(100)
      .lean();

    return res.status(200).json({
      success: true,
      connections,
    });
  } catch (error) {
    next(error);
  }
};

// LIST RESUMES FOR ADMIN
export const getAdminResumes = async (req, res, next) => {
  try {
    const filter = {};
    const search = String(req.query.search || "").trim();
    if (search) {
      filter.title = new RegExp(escapeRegex(search), "i");
    }

    const resumes = await Resume.find(filter)
      .populate("candidate", "name email")
      .sort({ updatedAt: -1 })
      .limit(100)
      .lean();

    return res.status(200).json({
      success: true,
      resumes,
    });
  } catch (error) {
    next(error);
  }
};
