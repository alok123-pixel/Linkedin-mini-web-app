import mongoose from "mongoose";
import Application from "../models/application/application.model.js";
import Job from "../models/job/job.model.js";
import CompanyProfile from "../models/companyprofile.model.js";
import CandidateProfile from "../models/candidateprofile.model.js";
import Resume from "../models/resume/resume.model.js";
import { createNotification } from "../utils/createNotification.js";
import {
  sendApplicationReceivedEmail,
  sendApplicationStatusEmail,
} from "../utils/applicationEmails.js";

const ALLOWED_APPLICATION_STATUSES = [
  "pending",
  "reviewed",
  "shortlisted",
  "rejected",
  "accepted",
];

// APPLY TO A JOB (Candidate only)
export const applyToJob = async (req, res, next) => {
  try {
    const { jobId } = req.params;
    const { coverLetter, resume, resumeUrl, resumeFileName } = req.body;

    if (!mongoose.Types.ObjectId.isValid(jobId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID",
      });
    }

    const job = await Job.findById(jobId).populate(
      "company",
      "name email role status isVerified"
    );

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found",
      });
    }

    if (
      !job.company ||
      job.company.status !== "active" ||
      !job.company.isVerified
    ) {
      return res.status(403).json({
        success: false,
        message:
          "Only jobs from admin-verified companies are accepting applications",
      });
    }

    if (job.status !== "active") {
      return res.status(400).json({
        success: false,
        message: "This job is no longer accepting applications",
      });
    }

    if (
      job.applicationDeadline &&
      new Date(job.applicationDeadline) < new Date()
    ) {
      return res.status(400).json({
        success: false,
        message: "The application deadline for this job has passed",
      });
    }

    const existingApplication = await Application.findOne({
      candidate: req.user._id,
      job: jobId,
    });

    if (existingApplication) {
      return res.status(409).json({
        success: false,
        message: "You have already applied to this job",
      });
    }

    let validResumeId;
    let resumeLabel = "";
    if (resume) {
      if (!mongoose.Types.ObjectId.isValid(resume)) {
        return res.status(400).json({
          success: false,
          message: "Invalid resume ID",
        });
      }

      const ownedResume = await Resume.findOne({
        _id: resume,
        candidate: req.user._id,
      });

      if (!ownedResume) {
        return res.status(404).json({
          success: false,
          message: "Resume not found",
        });
      }
      validResumeId = ownedResume._id;
      resumeLabel = ownedResume.title || "Platform Resume";
    }

    let validResumeUrl = "";
    if (resumeUrl) {
      const trimmedUrl = String(resumeUrl).trim();
      if (!/^https?:\/\/.+/i.test(trimmedUrl)) {
        return res.status(400).json({
          success: false,
          message: "Invalid resume URL",
        });
      }
      validResumeUrl = trimmedUrl;
      if (!resumeLabel) {
        resumeLabel = resumeFileName
          ? String(resumeFileName).trim().slice(0, 200)
          : "Uploaded Resume";
      }
    }

    const application = await Application.create({
      candidate: req.user._id,
      job: jobId,
      coverLetter: coverLetter ? String(coverLetter).trim() : "",
      ...(validResumeId ? { resume: validResumeId } : {}),
      ...(validResumeUrl
        ? {
            resumeUrl: validResumeUrl,
            resumeFileName: resumeFileName
              ? String(resumeFileName).trim().slice(0, 200)
              : "Resume",
          }
        : {}),
    });

    await createNotification({
      recipient: job.company._id || job.company,
      actor: req.user._id,
      type: "job_applied",
      message: `${req.user.name} applied for ${job.title}`,
      link: "/jobs",
      entityType: "application",
      entityId: application._id,
    });

    try {
      const companyProfile = await CompanyProfile.findOne({
        user: job.company._id,
      })
        .select("companyName location website industry logo")
        .lean();

      await sendApplicationReceivedEmail({
        candidate: req.user,
        job,
        companyUser: job.company,
        companyProfile,
        resumeLabel,
      });
    } catch (emailError) {
      console.error(
        "Application confirmation email error:",
        emailError.message
      );
    }

    return res.status(201).json({
      success: true,
      message: "Application submitted successfully",
      application,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "You have already applied to this job",
      });
    }
    next(error);
  }
};

// GET CANDIDATE'S OWN APPLICATIONS (Candidate only)
export const getMyApplications = async (req, res, next) => {
  try {
    const applications = await Application.find({
      candidate: req.user._id,
    })
      .populate({
        path: "job",
        select:
          "title location employmentType salary status company applicationDeadline",
        populate: {
          path: "company",
          select: "name email",
        },
      })
      .sort({ appliedAt: -1 })
      .lean();

    const companyIds = [
      ...new Set(
        applications
          .map((app) => app.job?.company?._id?.toString())
          .filter(Boolean)
      ),
    ];

    const companyProfiles = await CompanyProfile.find({
      user: { $in: companyIds },
    })
      .select("user companyName logo industry location")
      .lean();

    const companyProfileMap = new Map(
      companyProfiles.map((cp) => [cp.user.toString(), cp])
    );

    const enrichedApplications = applications.map((app) => ({
      ...app,
      companyProfile: app.job?.company?._id
        ? companyProfileMap.get(app.job.company._id.toString()) || null
        : null,
    }));

    return res.status(200).json({
      success: true,
      applications: enrichedApplications,
    });
  } catch (error) {
    next(error);
  }
};

// GET APPLICATIONS FOR A SPECIFIC JOB (Owner company only)
export const getJobApplications = async (req, res, next) => {
  try {
    const { jobId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(jobId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid job ID",
      });
    }

    const job = await Job.findById(jobId).select("company").lean();

    if (!job) {
      return res.status(404).json({
        success: false,
        message: "Job not found",
      });
    }

    const jobCompanyId = job.company?._id?.toString() || job.company?.toString();
    if (jobCompanyId !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only view applications for your own jobs",
      });
    }

    const applications = await Application.find({ job: jobId })
      .populate("candidate", "name email role")
      .populate("resume", "title template")
      .sort({ appliedAt: -1 })
      .lean();

    const candidateIds = applications
      .map((app) => app.candidate?._id?.toString())
      .filter(Boolean);

    const candidateProfiles = await CandidateProfile.find({
      user: { $in: candidateIds },
    })
      .select("user headline location profileImage skills education experience")
      .lean();

    const candidateProfileMap = new Map(
      candidateProfiles.map((cp) => [cp.user.toString(), cp])
    );

    const enrichedApplications = applications.map((app) => ({
      ...app,
      candidateProfile: app.candidate?._id
        ? candidateProfileMap.get(app.candidate._id.toString()) || null
        : null,
    }));

    return res.status(200).json({
      success: true,
      applications: enrichedApplications,
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE APPLICATION STATUS (Owner company only)
export const updateApplicationStatus = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application ID",
      });
    }

    if (!ALLOWED_APPLICATION_STATUSES.includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Invalid application status",
      });
    }

    const application = await Application.findById(id)
      .populate("job")
      .populate("candidate", "name email");

    if (!application) {
      return res.status(404).json({
        success: false,
        message: "Application not found",
      });
    }

    if (
      !application.job ||
      application.job.company.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: "You can only update applications for your own jobs",
      });
    }

    const previousStatus = application.status;
    application.status = status;
    await application.save();

    await createNotification({
      recipient: application.candidate?._id || application.candidate,
      actor: req.user._id,
      type: "application_status",
      message: `Your application for ${application.job.title} was marked ${status}`,
      link: "/jobs",
      entityType: "application",
      entityId: application._id,
    });

    if (status !== previousStatus) {
      try {
        const companyProfile = await CompanyProfile.findOne({
          user: req.user._id,
        })
          .select("companyName location website industry logo")
          .lean();

        await sendApplicationStatusEmail({
          candidate: application.candidate,
          job: application.job,
          companyUser: req.user,
          companyProfile,
          status,
        });
      } catch (emailError) {
        console.error(
          "Application status update email error:",
          emailError.message
        );
      }
    }

    return res.status(200).json({
      success: true,
      message: "Application status updated",
      application,
    });
  } catch (error) {
    next(error);
  }
};
