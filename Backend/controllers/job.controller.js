import mongoose from "mongoose";
import Job from "../models/job/job.model.js";
import CompanyProfile from "../models/companyprofile.model.js";
import Application from "../models/application/application.model.js";
import User from "../models/user.model.js";
import { notifyAdmins } from "../utils/createNotification.js";

const ALLOWED_EMPLOYMENT_TYPES = [
  "full-time",
  "part-time",
  "internship",
  "contract",
];

const CANDIDATE_EXPERIENCE_RANGES = {
  fresher: { min: 0, max: 0 },
  "1-2": { min: 1, max: 2 },
  "3-5": { min: 3, max: 5 },
  "6+": { min: 6 },
};

const COMPANY_EDITABLE_STATUSES = ["draft", "active", "closed"];

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function parseSkills(skills) {
  if (Array.isArray(skills)) {
    return skills.map((s) => String(s).trim()).filter(Boolean);
  }
  if (typeof skills === "string") {
    return skills
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

function buildNumberRange(range) {
  if (!range || typeof range !== "object") return undefined;
  const result = {};
  if (range.min !== undefined && range.min !== "" && range.min !== null) {
    const minVal = Number(range.min);
    if (!Number.isNaN(minVal) && minVal >= 0) result.min = minVal;
  }
  if (range.max !== undefined && range.max !== "" && range.max !== null) {
    const maxVal = Number(range.max);
    if (!Number.isNaN(maxVal) && maxVal >= 0) result.max = maxVal;
  }
  if (range.currency) {
    result.currency = String(range.currency).trim();
  }
  return Object.keys(result).length > 0 ? result : undefined;
}

async function enrichJobs(jobs, user) {
  if (!jobs.length) return [];

  const companyIds = [
    ...new Set(
      jobs.map((job) =>
        typeof job.company === "object" && job.company?._id
          ? job.company._id.toString()
          : job.company.toString()
      )
    ),
  ];

  const jobIds = jobs.map((job) => job._id);

  const [companyProfiles, companyUsers, applicantCounts, candidateApps] =
    await Promise.all([
      CompanyProfile.find({ user: { $in: companyIds } })
        .select("user companyName logo industry location")
        .lean(),
      User.find({ _id: { $in: companyIds } })
        .select("isVerified")
        .lean(),
      Application.aggregate([
        { $match: { job: { $in: jobIds } } },
        { $group: { _id: "$job", count: { $sum: 1 } } },
      ]),
      user?.role === "candidate"
        ? Application.find({
            job: { $in: jobIds },
            candidate: user._id,
          })
            .select("job status")
            .lean()
        : Promise.resolve([]),
    ]);

  const companyProfileMap = new Map(
    companyProfiles.map((cp) => [cp.user.toString(), cp])
  );
  const companyVerifiedMap = new Map(
    companyUsers.map((cu) => [cu._id.toString(), Boolean(cu.isVerified)])
  );
  const applicantCountMap = new Map(
    applicantCounts.map((item) => [item._id.toString(), item.count])
  );
  const candidateAppMap = new Map(
    candidateApps.map((app) => [app.job.toString(), app.status])
  );

  return jobs.map((job) => {
    const companyId =
      typeof job.company === "object" && job.company?._id
        ? job.company._id.toString()
        : job.company.toString();
    const jobId = job._id.toString();

    return {
      ...job,
      companyVerified: companyVerifiedMap.get(companyId) || false,
      companyProfile: companyProfileMap.get(companyId) || null,
      applicantsCount: applicantCountMap.get(jobId) || 0,
      hasApplied: candidateAppMap.has(jobId),
      applicationStatus: candidateAppMap.get(jobId) || null,
    };
  });
}

// CREATE JOB (Company only)
export const createJob = async (req, res, next) => {
  try {
    const {
      title,
      description,
      location,
      employmentType,
      department,
      salary,
      experience,
      skills,
      openings,
      status,
      applicationDeadline,
    } = req.body;

    if (!title?.trim() || !description?.trim() || !location?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Title, description, and location are required",
      });
    }

    if (!ALLOWED_EMPLOYMENT_TYPES.includes(employmentType)) {
      return res.status(400).json({
        success: false,
        message: "Invalid employment type",
      });
    }

    const jobStatus = status || "active";
    if (!COMPANY_EDITABLE_STATUSES.includes(jobStatus)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job status",
      });
    }

    const jobData = {
      company: req.user._id,
      title: title.trim(),
      description: description.trim(),
      location: location.trim(),
      employmentType,
      department: department?.trim() || "Software & Web Development",
      skills: parseSkills(skills),
      openings: Math.max(1, parseInt(openings, 10) || 1),
      status: jobStatus,
    };

    const parsedSalary = buildNumberRange(salary);
    if (parsedSalary) jobData.salary = parsedSalary;

    const parsedExperience = buildNumberRange(experience);
    if (parsedExperience) jobData.experience = parsedExperience;

    if (applicationDeadline) {
      jobData.applicationDeadline = new Date(applicationDeadline);
    }

    const createdJob = await Job.create(jobData);
    await createdJob.populate("company", "name email role");

    const [enrichedJob] = await enrichJobs([createdJob.toObject()], req.user);

    const companyDisplayName =
      enrichedJob?.companyProfile?.companyName ||
      enrichedJob?.company?.name ||
      req.user.name ||
      "A company";
    const jobActionLabel =
      createdJob.status === "active"
        ? "posted a new job"
        : `created a ${createdJob.status} job`;

    await notifyAdmins({
      actor: req.user._id,
      type: "job_created",
      message: `${companyDisplayName} ${jobActionLabel}: ${createdJob.title}`,
      link: "/admin?tab=jobs",
      entityType: "job",
      entityId: createdJob._id,
    });

    return res.status(201).json({
      success: true,
      message: "Job created successfully",
      job: enrichedJob,
    });
  } catch (error) {
    next(error);
  }
};

// GET ALL ACTIVE JOBS (Authenticated users)
export const getAllJobs = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 12));
    const skip = (page - 1) * limit;

    const filter = { status: "active" };
    const andConditions = [];

    // Companies on the job board only see their own active job posts;
    // candidates and other non-admin users only see active jobs from admin-verified active companies.
    if (req.user.role === "company") {
      filter.company = req.user._id;
    } else if (req.user.role !== "admin") {
      const verifiedCompanyIds = await User.find({
        role: "company",
        status: "active",
        isVerified: true,
      }).distinct("_id");
      filter.company = { $in: verifiedCompanyIds };
    }

    if (
      req.query.employmentType &&
      ALLOWED_EMPLOYMENT_TYPES.includes(req.query.employmentType)
    ) {
      filter.employmentType = req.query.employmentType;
    }

    if (req.query.department && req.query.department.trim()) {
      filter.department = new RegExp(
        `^${escapeRegex(req.query.department.trim())}$`,
        "i"
      );
    }

    if (req.query.location && req.query.location.trim()) {
      filter.location = new RegExp(escapeRegex(req.query.location.trim()), "i");
    }

    const candidateExperience =
      typeof req.query.candidateExperience === "string" &&
      Object.prototype.hasOwnProperty.call(
        CANDIDATE_EXPERIENCE_RANGES,
        req.query.candidateExperience
      )
        ? CANDIDATE_EXPERIENCE_RANGES[req.query.candidateExperience]
        : undefined;
    if (candidateExperience) {
      if (candidateExperience.max !== undefined) {
        andConditions.push({
          $or: [
            { "experience.min": { $lte: candidateExperience.max } },
            { "experience.min": { $exists: false } },
          ],
        });
      }
      andConditions.push({
        $or: [
          { "experience.max": { $gte: candidateExperience.min } },
          { "experience.max": { $exists: false } },
        ],
      });
    }

    const minSalary = Number(req.query.minSalary);
    if (!Number.isNaN(minSalary) && minSalary > 0) {
      andConditions.push({
        $or: [
          { "salary.max": { $gte: minSalary } },
          { "salary.min": { $gte: minSalary } },
        ],
      });
    }

    const maxSalary = Number(req.query.maxSalary);
    if (!Number.isNaN(maxSalary) && maxSalary > 0) {
      andConditions.push({
        "salary.min": { $lte: maxSalary },
      });
    }

    if (req.query.search && req.query.search.trim()) {
      const regex = new RegExp(escapeRegex(req.query.search.trim()), "i");
      andConditions.push({
        $or: [
          { title: regex },
          { location: regex },
          { department: regex },
          { skills: regex },
        ],
      });
    }

    if (andConditions.length > 0) {
      filter.$and = andConditions;
    }

    const [jobs, totalJobs] = await Promise.all([
      Job.find(filter)
        .populate("company", "name email role")
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean(),
      Job.countDocuments(filter),
    ]);

    const enrichedJobs = await enrichJobs(jobs, req.user);

    return res.status(200).json({
      success: true,
      jobs: enrichedJobs,
      pagination: {
        page,
        limit,
        totalJobs,
        totalPages: Math.ceil(totalJobs / limit),
      },
    });
  } catch (error) {
    next(error);
  }
};

// GET COMPANY'S OWN JOBS (Company only)
export const getMyCompanyJobs = async (req, res, next) => {
  try {
    const jobs = await Job.find({ company: req.user._id })
      .populate("company", "name email role")
      .sort({ createdAt: -1 })
      .lean();

    const enrichedJobs = await enrichJobs(jobs, req.user);

    return res.status(200).json({
      success: true,
      jobs: enrichedJobs,
    });
  } catch (error) {
    next(error);
  }
};

// GET SINGLE JOB
export const getJobById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID",
      });
    }

    const job = await Job.findById(id)
      .populate("company", "name email role isVerified")
      .lean();

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found",
      });
    }

    const isOwner = job.company?._id?.toString() === req.user._id.toString();
    if (job.status !== "active" && !isOwner && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message: "This job is not available",
      });
    }

    if (!job.company?.isVerified && !isOwner && req.user.role !== "admin") {
      return res.status(403).json({
        success: false,
        message:
          "This job is from a company pending admin verification and is not available yet",
      });
    }

    const [enrichedJob] = await enrichJobs([job], req.user);

    return res.status(200).json({
      success: true,
      job: enrichedJob,
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE JOB (Owner company only)
export const updateJob = async (req, res, next) => {
  try {
    const { id } = req.params;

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

    if (job.company.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only update your own jobs",
      });
    }

    if (job.status === "restricted") {
      return res.status(403).json({
        success: false,
        message: "Restricted jobs cannot be modified",
      });
    }

    const {
      title,
      description,
      location,
      employmentType,
      department,
      salary,
      experience,
      skills,
      openings,
      status,
      applicationDeadline,
    } = req.body;

    if (title !== undefined) {
      if (!title.trim()) {
        return res.status(400).json({
          success: false,
          message: "Job title cannot be empty",
        });
      }
      job.title = title.trim();
    }

    if (description !== undefined) {
      if (!description.trim()) {
        return res.status(400).json({
          success: false,
          message: "Job description cannot be empty",
        });
      }
      job.description = description.trim();
    }

    if (location !== undefined) {
      if (!location.trim()) {
        return res.status(400).json({
          success: false,
          message: "Job location cannot be empty",
        });
      }
      job.location = location.trim();
    }

    if (employmentType !== undefined) {
      if (!ALLOWED_EMPLOYMENT_TYPES.includes(employmentType)) {
        return res.status(400).json({
          success: false,
          message: "Invalid employment type",
        });
      }
      job.employmentType = employmentType;
    }

    if (department !== undefined) {
      job.department = department?.trim() || "Other";
    }

    if (status !== undefined) {
      if (!COMPANY_EDITABLE_STATUSES.includes(status)) {
        return res.status(400).json({
          success: false,
          message: "Invalid job status",
        });
      }
      job.status = status;
    }

    if (skills !== undefined) {
      job.skills = parseSkills(skills);
    }

    if (openings !== undefined) {
      job.openings = Math.max(1, parseInt(openings, 10) || 1);
    }

    if (salary !== undefined) {
      job.salary = buildNumberRange(salary) || {};
    }

    if (experience !== undefined) {
      job.experience = buildNumberRange(experience) || {};
    }

    if (applicationDeadline !== undefined) {
      job.applicationDeadline = applicationDeadline
        ? new Date(applicationDeadline)
        : undefined;
    }

    await job.save();
    await job.populate("company", "name email role");

    const [enrichedJob] = await enrichJobs([job.toObject()], req.user);

    return res.status(200).json({
      success: true,
      message: "Job updated successfully",
      job: enrichedJob,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE JOB (Owner company only)
export const deleteJob = async (req, res, next) => {
  try {
    const { id } = req.params;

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

    if (job.company.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own jobs",
      });
    }

    await Promise.all([
      Job.findByIdAndDelete(id),
      Application.deleteMany({ job: id }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Job deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
