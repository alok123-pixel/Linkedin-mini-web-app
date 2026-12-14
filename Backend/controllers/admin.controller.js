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
import { createNotification } from "../utils/createNotification.js";
import { getOrSetCache, invalidateCachePrefix } from "../utils/ttlCache.js";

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
  } finally {
    invalidateCachePrefix("admin:");
    if (targetType === "resume") {
      invalidateCachePrefix("templates:");
    }
  }
}

// PLATFORM OVERVIEW STATS
export const getAdminStats = async (req, res, next) => {
  try {
    const payload = await getOrSetCache("admin:stats", 30 * 1000, async () => {
      const [
        totalUsers,
        candidatesCount,
        companiesCount,
        verifiedCompanies,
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
        User.countDocuments({ role: "company", isVerified: true }),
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

      return {
        success: true,
        stats: {
          users: {
            total: totalUsers,
            candidates: candidatesCount,
            companies: companiesCount,
            verifiedCompanies,
            unverifiedCompanies: Math.max(
              0,
              companiesCount - verifiedCompanies
            ),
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
      };
    });

    return res.status(200).json(payload);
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
      .populate("company", "name email isVerified")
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
    const templates = await getOrSetCache(
      "templates:admin",
      5 * 60 * 1000,
      async () =>
        ResumeTemplate.find()
          .sort({ createdAt: 1 })
          .lean()
    );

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
const ALLOWED_RANGES = new Set([7, 14, 30, 90]);
const ALLOWED_PERIODS = new Set(["day", "week", "month", "year"]);

function getIsoWeekKey(date) {
  const utc = new Date(
    Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate())
  );
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const isoYear = utc.getUTCFullYear();
  const yearStart = new Date(Date.UTC(isoYear, 0, 1));
  const isoWeek = Math.ceil(((utc - yearStart) / 86400000 + 1) / 7);
  return `${isoYear}-W${String(isoWeek).padStart(2, "0")}`;
}

function buildTimeBuckets(period, days, now) {
  const buckets = [];
  const bucketMap = new Map();
  let startDate;
  let dateFormat;

  if (period === "week") {
    dateFormat = "%G-W%V";
    const dayNum = now.getUTCDay() || 7;
    const currentMonday = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() - (dayNum - 1)
      )
    );
    const totalWeeks = 8;
    startDate = new Date(currentMonday);
    startDate.setUTCDate(currentMonday.getUTCDate() - (totalWeeks - 1) * 7);

    for (let i = 0; i < totalWeeks; i += 1) {
      const d = new Date(startDate);
      d.setUTCDate(startDate.getUTCDate() + i * 7);
      const key = getIsoWeekKey(d);
      const shortDate = d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      });
      const entry = {
        date: key,
        label: `W${key.split("-W")[1]} (${shortDate})`,
        users: 0,
        posts: 0,
        jobs: 0,
        applications: 0,
      };
      buckets.push(entry);
      bucketMap.set(key, entry);
    }
  } else if (period === "month") {
    dateFormat = "%Y-%m";
    const totalMonths = 12;
    startDate = new Date(
      Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - (totalMonths - 1), 1)
    );

    for (let i = 0; i < totalMonths; i += 1) {
      const d = new Date(
        Date.UTC(startDate.getUTCFullYear(), startDate.getUTCMonth() + i, 1)
      );
      const key = d.toISOString().slice(0, 7);
      const label = d.toLocaleDateString("en-US", {
        month: "short",
        year: "2-digit",
        timeZone: "UTC",
      });
      const entry = {
        date: key,
        label,
        users: 0,
        posts: 0,
        jobs: 0,
        applications: 0,
      };
      buckets.push(entry);
      bucketMap.set(key, entry);
    }
  } else if (period === "year") {
    dateFormat = "%Y";
    const totalYears = 5;
    const startYear = now.getUTCFullYear() - (totalYears - 1);
    startDate = new Date(Date.UTC(startYear, 0, 1));

    for (let i = 0; i < totalYears; i += 1) {
      const key = String(startYear + i);
      const entry = {
        date: key,
        label: key,
        users: 0,
        posts: 0,
        jobs: 0,
        applications: 0,
      };
      buckets.push(entry);
      bucketMap.set(key, entry);
    }
  } else {
    dateFormat = "%Y-%m-%d";
    startDate = new Date(
      Date.UTC(
        now.getUTCFullYear(),
        now.getUTCMonth(),
        now.getUTCDate() - (days - 1)
      )
    );

    for (let i = 0; i < days; i += 1) {
      const d = new Date(startDate);
      d.setUTCDate(startDate.getUTCDate() + i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC",
      });
      const entry = {
        date: key,
        label,
        users: 0,
        posts: 0,
        jobs: 0,
        applications: 0,
      };
      buckets.push(entry);
      bucketMap.set(key, entry);
    }
  }

  return { startDate, dateFormat, buckets, bucketMap };
}

export const getAdminAnalytics = async (req, res, next) => {
  try {
    const rawPeriod = String(req.query.period || "day").toLowerCase();
    const period = ALLOWED_PERIODS.has(rawPeriod) ? rawPeriod : "day";

    const parsedDays = Number.parseInt(
      String(req.query.range || "7d").replace(/d$/i, ""),
      10
    );
    const days = ALLOWED_RANGES.has(parsedDays) ? parsedDays : 7;

    const roleFilter = ["candidate", "company", "admin"].includes(
      req.query.role
    )
      ? req.query.role
      : "";
    const jobStatusFilter = ["active", "draft", "closed", "restricted"].includes(
      req.query.jobStatus
    )
      ? req.query.jobStatus
      : "";
    const verifiedOnly = req.query.verifiedOnly === "true";

    const cacheKey = `admin:analytics:${period}:${days}:${roleFilter || "all"}:${jobStatusFilter || "all"}:${verifiedOnly}`;
    const payload = await getOrSetCache(cacheKey, 30 * 1000, async () => {
    const now = new Date();
    const {
      startDate,
      dateFormat,
      buckets: dayBuckets,
      bucketMap,
    } = buildTimeBuckets(period, days, now);

    const verifiedCompanyIds = verifiedOnly
      ? await User.find({
          role: "company",
          isVerified: true,
        }).distinct("_id")
      : null;

    const userMatch = roleFilter ? { role: roleFilter } : {};
    const jobMatch = {
      ...(jobStatusFilter ? { status: jobStatusFilter } : {}),
      ...(verifiedCompanyIds ? { company: { $in: verifiedCompanyIds } } : {}),
    };

    const verifiedJobIds =
      verifiedCompanyIds || jobStatusFilter
        ? await Job.find(jobMatch).distinct("_id")
        : null;
    const applicationMatch = verifiedJobIds
      ? { job: { $in: verifiedJobIds } }
      : {};

    const groupByPeriod = (Model, extraMatch = {}) =>
      Model.aggregate([
        { $match: { createdAt: { $gte: startDate }, ...extraMatch } },
        {
          $group: {
            _id: {
              $dateToString: { format: dateFormat, date: "$createdAt" },
            },
            count: { $sum: 1 },
          },
        },
      ]);

    const [
      totalUsers,
      candidatesCount,
      companiesCount,
      verifiedCompanies,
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
      User.countDocuments(userMatch),
      User.countDocuments({ role: "candidate" }),
      User.countDocuments({ role: "company" }),
      User.countDocuments({ role: "company", isVerified: true }),
      User.countDocuments({ ...userMatch, status: "restricted" }),
      Post.countDocuments(),
      Post.countDocuments({ status: "restricted" }),
      Job.countDocuments(jobMatch),
      Job.countDocuments({ ...jobMatch, status: "active" }),
      Application.countDocuments(applicationMatch),
      Connection.countDocuments({ status: "accepted" }),
      Resume.countDocuments(),
      ResumeTemplate.countDocuments({ isActive: true }),
      groupByPeriod(User, userMatch),
      groupByPeriod(Post),
      groupByPeriod(Job, jobMatch),
      groupByPeriod(Application, applicationMatch),
      User.aggregate([
        ...(Object.keys(userMatch).length ? [{ $match: userMatch }] : []),
        { $group: { _id: "$role", count: { $sum: 1 } } },
      ]),
      Application.aggregate([
        ...(Object.keys(applicationMatch).length
          ? [{ $match: applicationMatch }]
          : []),
        { $group: { _id: "$status", count: { $sum: 1 } } },
      ]),
      Job.aggregate([
        ...(Object.keys(jobMatch).length ? [{ $match: jobMatch }] : []),
        { $group: { _id: "$employmentType", count: { $sum: 1 } } },
      ]),
      Resume.aggregate([
        { $group: { _id: "$template", count: { $sum: 1 } } },
        { $sort: { count: -1 } },
      ]),
      User.find(userMatch)
        .select("name email role status isVerified createdAt")
        .sort({ createdAt: -1 })
        .limit(5)
        .lean(),
      Application.find(applicationMatch)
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

    return {
      success: true,
      generatedAt: new Date().toISOString(),
      filters: {
        period,
        range: `${days}d`,
        role: roleFilter,
        jobStatus: jobStatusFilter,
        verifiedOnly,
      },
      summary: {
        totalUsers,
        candidatesCount,
        companiesCount,
        verifiedCompanies,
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
    };
    });

    return res.status(200).json(payload);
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

// LIST ALL COMPANIES WITH PROFILE & JOB COUNTS FOR VERIFICATION
export const getAdminCompanies = async (req, res, next) => {
  try {
    const filter = { role: "company" };
    const search = String(req.query.search || "").trim();
    const verification = String(req.query.verification || "").trim();

    if (verification === "verified") {
      filter.isVerified = true;
    } else if (verification === "unverified") {
      filter.isVerified = { $ne: true };
    }

    const companies = await User.find(filter)
      .select("-password -refreshTokenHash")
      .sort({ createdAt: -1 })
      .limit(100)
      .lean();

    const companyIds = companies.map((c) => c._id);

    const [profiles, jobStats] = await Promise.all([
      companyIds.length
        ? CompanyProfile.find({ user: { $in: companyIds } }).lean()
        : Promise.resolve([]),
      companyIds.length
        ? Job.aggregate([
            { $match: { company: { $in: companyIds } } },
            {
              $group: {
                _id: "$company",
                totalJobs: { $sum: 1 },
                activeJobs: {
                  $sum: { $cond: [{ $eq: ["$status", "active"] }, 1, 0] },
                },
              },
            },
          ])
        : Promise.resolve([]),
    ]);

    const profileMap = new Map(profiles.map((p) => [p.user.toString(), p]));
    const jobStatMap = new Map(jobStats.map((s) => [s._id.toString(), s]));

    let enriched = companies.map((comp) => {
      const idStr = comp._id.toString();
      const stats = jobStatMap.get(idStr) || { totalJobs: 0, activeJobs: 0 };
      return {
        ...comp,
        isVerified: Boolean(comp.isVerified),
        profile: profileMap.get(idStr) || null,
        totalJobs: stats.totalJobs,
        activeJobs: stats.activeJobs,
      };
    });

    if (search) {
      const regex = new RegExp(escapeRegex(search), "i");
      enriched = enriched.filter(
        (comp) =>
          regex.test(comp.name || "") ||
          regex.test(comp.email || "") ||
          regex.test(comp.profile?.companyName || "") ||
          regex.test(comp.profile?.industry || "")
      );
    }

    return res.status(200).json({
      success: true,
      companies: enriched,
    });
  } catch (error) {
    next(error);
  }
};

// VERIFY OR UNVERIFY A COMPANY (Admin only)
export const toggleCompanyVerification = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { isVerified, reason = "" } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid company ID",
      });
    }

    if (typeof isVerified !== "boolean") {
      return res.status(400).json({
        success: false,
        message: "isVerified must be a boolean",
      });
    }

    const companyUser = await User.findOne({
      _id: id,
      role: "company",
    }).select("-password");

    if (!companyUser) {
      return res.status(404).json({
        success: false,
        message: "Company account not found",
      });
    }

    const previousVerified = Boolean(companyUser.isVerified);
    companyUser.isVerified = isVerified;
    companyUser.verifiedAt = isVerified ? new Date() : null;
    companyUser.verifiedBy = isVerified ? req.user._id : null;
    await companyUser.save();

    await recordAuditLog({
      actor: req.user._id,
      action: isVerified ? "COMPANY_VERIFIED" : "COMPANY_UNVERIFIED",
      targetType: "user",
      targetId: companyUser._id,
      reason,
      metadata: {
        email: companyUser.email,
        previousVerified,
        newVerified: isVerified,
      },
    });

    await createNotification({
      recipient: companyUser._id,
      actor: req.user._id,
      type: "company_verification",
      message: isVerified
        ? "Your company is now verified! Candidates can view and apply to your job postings."
        : "Your company verification was removed by Admin. Your job postings are hidden from candidates.",
      link: "/company/profile",
      entityType: "job",
      entityId: companyUser._id,
    });

    return res.status(200).json({
      success: true,
      message: isVerified
        ? "Company verified successfully"
        : "Company verification removed",
      company: {
        _id: companyUser._id,
        name: companyUser.name,
        email: companyUser.email,
        isVerified: companyUser.isVerified,
        verifiedAt: companyUser.verifiedAt,
      },
    });
  } catch (error) {
    next(error);
  }
};
