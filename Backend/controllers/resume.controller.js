import mongoose from "mongoose";
import Resume from "../models/resume/resume.model.js";
import ResumeTemplate from "../models/resume/resumeTemplate.model.js";
import { sendEmail } from "../utils/sendEmail.js";
import { getOrSetCache } from "../utils/ttlCache.js";

function escapeHtml(value = "") {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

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

// GET ACTIVE RESUME TEMPLATES PROVIDED BY ADMIN
export const getAvailableResumeTemplates = async (req, res, next) => {
  try {
    const templates = await getOrSetCache(
      "templates:active",
      5 * 60 * 1000,
      async () =>
        ResumeTemplate.find({ isActive: true })
          .sort({ createdAt: 1 })
          .lean()
    );

    res.set("Cache-Control", "public, max-age=300");
    return res.status(200).json({
      success: true,
      templates,
    });
  } catch (error) {
    next(error);
  }
};

// CREATE RESUME (Candidate only)
export const createResume = async (req, res, next) => {
  try {
    const payload = pickResumeFields(req.body);

    const requestedSlug = payload.template
      ? String(payload.template).trim().toLowerCase()
      : null;

    const activeTemplate = requestedSlug
      ? await ResumeTemplate.findOne({
          slug: requestedSlug,
          isActive: true,
        }).lean()
      : await ResumeTemplate.findOne({ isActive: true })
          .sort({ createdAt: 1 })
          .lean();

    if (!activeTemplate) {
      return res.status(400).json({
        success: false,
        message: requestedSlug
          ? "Selected resume template is not available."
          : "No active resume templates are available right now.",
      });
    }

    const resume = await Resume.create({
      ...payload,
      candidate: req.user._id,
      title: payload.title?.trim() || "Untitled Resume",
      template: activeTemplate.slug,
      templateLayout: activeTemplate.layoutType,
      accentColor: payload.accentColor || activeTemplate.defaultAccentColor,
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

    if (!resume.templateLayout) {
      const tpl = await ResumeTemplate.findOne({ slug: resume.template })
        .select("layoutType")
        .lean();
      if (tpl?.layoutType) {
        resume.templateLayout = tpl.layoutType;
      }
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

    if (!resume.templateLayout) {
      const tpl = await ResumeTemplate.findOne({ slug: resume.template })
        .select("layoutType")
        .lean();
      if (tpl?.layoutType) {
        resume.templateLayout = tpl.layoutType;
      }
    }

    res.set("Cache-Control", "public, max-age=60");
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

    if (updates.template !== undefined) {
      const requestedSlug = String(updates.template).trim().toLowerCase();
      const activeTemplate = await ResumeTemplate.findOne({
        slug: requestedSlug,
        isActive: true,
      }).lean();

      if (!activeTemplate) {
        return res.status(400).json({
          success: false,
          message:
            "Selected resume template is not available. Choose an active admin template.",
        });
      }

      updates.template = activeTemplate.slug;
      updates.templateLayout = activeTemplate.layoutType;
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

// SEND RESUME LINK VIA EMAIL (Owner candidate only)
export const sendResumeEmail = async (req, res, next) => {
  try {
    const { id } = req.params;
    const { recipientEmail, subject, message, shareUrl } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid resume ID",
      });
    }

    const email = String(recipientEmail || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid recipient email address",
      });
    }

    const resume = await Resume.findById(id).lean();
    if (!resume) {
      return res.status(404).json({
        success: false,
        message: "Resume not found",
      });
    }

    if (resume.candidate.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You can only share your own resumes",
      });
    }

    const clientBase = (process.env.CLIENT_URL || "http://localhost:5173").replace(
      /\/+$/,
      ""
    );
    const resolvedShareUrl =
      shareUrl && /^https?:\/\/.+/i.test(String(shareUrl).trim())
        ? String(shareUrl).trim()
        : `${clientBase}/resumes/${resume._id}`;

    const senderName =
      resume.personal_info?.full_name || req.user.name || "A Brighter Member";
    const profession = resume.personal_info?.profession || "";
    const resumeTitle = resume.title || "Resume";
    const resolvedSubject =
      String(subject || "").trim() || `${senderName} shared a resume: ${resumeTitle}`;
    const noteText = String(message || "").trim();
    const skillsList = Array.isArray(resume.skills)
      ? resume.skills.slice(0, 8)
      : [];

    const text = [
      `${senderName} shared their resume (${resumeTitle}) with you on Brighter.`,
      profession ? `Role: ${profession}` : "",
      noteText ? `\nMessage:\n${noteText}` : "",
      resume.professional_summary
        ? `\nSummary:\n${resume.professional_summary}`
        : "",
      skillsList.length ? `\nKey Skills: ${skillsList.join(", ")}` : "",
      `\nView Full Resume: ${resolvedShareUrl}`,
    ]
      .filter(Boolean)
      .join("\n");

    const html = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; padding: 24px; color: #1f2937; background: #f8fafc; border-radius: 12px;">
        <div style="background: #ffffff; border: 1px solid #e2e8f0; border-radius: 12px; padding: 24px;">
          <h2 style="margin: 0 0 6px; color: #1d4ed8; font-size: 20px;">${escapeHtml(senderName)}</h2>
          ${
            profession
              ? `<p style="margin: 0 0 16px; color: #475569; font-size: 14px;">${escapeHtml(profession)}</p>`
              : ""
          }
          <p style="margin: 0 0 14px; font-size: 14px; line-height: 1.5;">
            Shared their resume <strong>${escapeHtml(resumeTitle)}</strong> with you via <strong>Brighter</strong>.
          </p>
          ${
            noteText
              ? `<div style="margin: 14px 0; padding: 12px 14px; background: #f1f5f9; border-left: 4px solid #2563eb; border-radius: 6px; font-size: 13px; white-space: pre-line;">${escapeHtml(noteText)}</div>`
              : ""
          }
          ${
            resume.professional_summary
              ? `<p style="margin: 14px 0; font-size: 13px; color: #334155; line-height: 1.5;"><strong>Summary:</strong> ${escapeHtml(resume.professional_summary)}</p>`
              : ""
          }
          ${
            skillsList.length
              ? `<p style="margin: 14px 0; font-size: 13px; color: #334155;"><strong>Skills:</strong> ${skillsList.map((s) => escapeHtml(s)).join(" · ")}</p>`
              : ""
          }
          <div style="margin-top: 22px;">
            <a href="${escapeHtml(resolvedShareUrl)}" target="_blank" rel="noopener noreferrer" style="display: inline-block; background: #2563eb; color: #ffffff; text-decoration: none; padding: 11px 20px; border-radius: 8px; font-size: 14px; font-weight: 600;">
              View Full Resume
            </a>
          </div>
          <p style="margin: 16px 0 0; font-size: 12px; color: #64748b; word-break: break-all;">
            Or open link: <a href="${escapeHtml(resolvedShareUrl)}" style="color: #2563eb;">${escapeHtml(resolvedShareUrl)}</a>
          </p>
        </div>
      </div>
    `;

    await sendEmail({
      to: email,
      subject: resolvedSubject,
      text,
      html,
      replyTo: resume.personal_info?.email || req.user.email,
    });

    return res.status(200).json({
      success: true,
      message: `Resume sent to ${email}`,
    });
  } catch (error) {
    if (error.statusCode) {
      return res.status(error.statusCode).json({
        success: false,
        message: error.message,
      });
    }
    next(error);
  }
};
