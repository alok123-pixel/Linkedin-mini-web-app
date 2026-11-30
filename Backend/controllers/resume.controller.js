import mongoose from "mongoose";
import Resume from "../models/resume/resume.model.js";

const ALLOWED_FIELDS = [
  "title",
  "template",
  "accentColor",
  "professional_summary",
  "skills",
  "personal_info",
  "experience",
  "project",
  "education",
];

function pickResumeFields(body) {
  const data = {};
  ALLOWED_FIELDS.forEach((field) => {
    if (body[field] !== undefined) {
      data[field] = body[field];
    }
  });
  return data;
}

// CREATE RESUME (Candidate only)
export const createResume = async (req, res, next) => {
  try {
    const payload = pickResumeFields(req.body);

    const resume = await Resume.create({
      ...payload,
      candidate: req.user._id,
      title: payload.title?.trim() || "Untitled Resume",
    });

    return res.status(201).json({
      success: true,
      message: "Resume created successfully",
      resume,
    });
  } catch (error) {
    next(error);
  }
};

// GET MY RESUMES (Candidate only)
export const getMyResumes = async (req, res, next) => {
  try {
    const resumes = await Resume.find({ candidate: req.user._id })
      .sort({ updatedAt: -1 })
      .lean();

    return res.status(200).json({
      success: true,
      resumes,
    });
  } catch (error) {
    next(error);
  }
};

// GET RESUME BY ID (Owner candidate)
export const getResumeById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid resume ID",
      });
    }

    const resume = await Resume.findById(id).lean();

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: "Resume not found",
      });
    }

    if (
      resume.candidate.toString() !== req.user._id.toString() &&
      req.user.role !== "admin"
    ) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view this resume",
      });
    }

    return res.status(200).json({
      success: true,
      resume,
    });
  } catch (error) {
    next(error);
  }
};

// GET PUBLIC SHAREABLE RESUME BY ID
export const getPublicResumeById = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid resume ID",
      });
    }

    const resume = await Resume.findById(id).lean();

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: "Resume not found",
      });
    }

    return res.status(200).json({
      success: true,
      resume,
    });
  } catch (error) {
    next(error);
  }
};

// UPDATE RESUME (Owner candidate only)
export const updateResume = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid resume ID",
      });
    }

    const resume = await Resume.findById(id);

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: "Resume not found",
      });
    }

    if (resume.candidate.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only update your own resumes",
      });
    }

    const updates = pickResumeFields(req.body);

    if (typeof updates.title === "string") {
      updates.title = updates.title.trim() || "Untitled Resume";
    }

    Object.assign(resume, updates);
    await resume.save();

    return res.status(200).json({
      success: true,
      message: "Resume saved successfully",
      resume,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE RESUME (Owner candidate only)
export const deleteResume = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid resume ID",
      });
    }

    const resume = await Resume.findById(id);

    if (!resume) {
      return res.status(404).json({
        success: false,
        message: "Resume not found",
      });
    }

    if (resume.candidate.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only delete your own resumes",
      });
    }

    await resume.deleteOne();

    return res.status(200).json({
      success: true,
      message: "Resume deleted successfully",
    });
  } catch (error) {
    next(error);
  }
};
