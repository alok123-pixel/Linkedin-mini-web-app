import Resume from "../models/resume/resume.model.js";
import ResumeTemplate from "../models/resume/resumeTemplate.model.js";
import ai, { getAiModels } from "../config/ai.js";

async function runChatCompletionWithFallback({
  models,
  requestBody,
  timeoutMs,
  transformResponse,
}) {
  let lastError = null;

  for (const model of models) {
    try {
      const response = await ai.chat.completions.create(
        {
          ...requestBody,
          model,
        },
        {
          timeout: timeoutMs,
          maxRetries: 0,
        }
      );

      const content = response?.choices?.[0]?.message?.content?.trim();
      if (!content) {
        throw new Error(`AI model ${model} returned an empty response`);
      }

      return transformResponse ? transformResponse(content, model) : content;
    } catch (error) {
      lastError = error;
      console.warn(
        `AI call failed on model "${model}":`,
        error?.status || "",
        error?.message || error
      );
    }
  }

  const finalError = new Error(
    lastError?.message || "AI service is currently unavailable."
  );
  finalError.statusCode = lastError?.status || lastError?.statusCode || 503;
  throw finalError;
}

async function generateEnhancedText(systemPrompt, userContent) {
  return runChatCompletionWithFallback({
    models: getAiModels("OPENAI_ENHANCE_MODEL"),
    timeoutMs: 12000,
    requestBody: {
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: userContent },
      ],
      max_tokens: 260,
      temperature: 0.6,
    },
  });
}

function createEnhanceHandler(systemPrompt) {
  return async (req, res) => {
    try {
      const { userContent } = req.body;

      if (!userContent || !String(userContent).trim()) {
        return res.status(400).json({
          success: false,
          message: "Missing required fields",
        });
      }

      const enhancedContent = await generateEnhancedText(
        systemPrompt,
        String(userContent).trim()
      );

      return res.status(200).json({
        success: true,
        enhancedContent,
      });
    } catch (error) {
      return res.status(error.statusCode || 400).json({
        success: false,
        message: error.message || "AI enhancement failed",
      });
    }
  };
}

// POST: /api/ai/enhance-pro-sum
export const enhanceProfessionalSummary = createEnhanceHandler(
  "You are an expert in resume writing. Your task is to enhance the professional summary of a resume. The summary should be in 2-3 sentences highlighting key skills, experience, and career objectives. Make it compelling and ATS-friendly. Return only the enhanced summary text with no extra commentary or options."
);

// POST: /api/ai/enhance-pro-desc (and /api/ai/enhance-job-desc)

export const enhanceJobDescription = createEnhanceHandler(
  "You are an expert in resume writing. Your task is to enhance the job description of a resume. The job description should be 2-3 sentences highlighting key responsibilities and achievements. Use strong action verbs and quantifiable results where possible. Make it ATS-friendly. Return only the enhanced description text with no extra commentary or options."
);

function parseAiJson(rawContent) {
  const cleaned = String(rawContent || "")
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```$/i, "")
    .trim();

  return JSON.parse(cleaned);
}

function sanitizeExtractedResume(parsed = {}) {
  const info =
    parsed.personal_info && typeof parsed.personal_info === "object"
      ? parsed.personal_info
      : {};

  return {
    professional_summary:
      typeof parsed.professional_summary === "string"
        ? parsed.professional_summary.trim()
        : "",
    skills: Array.isArray(parsed.skills)
      ? parsed.skills.map((s) => String(s).trim()).filter(Boolean)
      : [],
    personal_info: {
      image: typeof info.image === "string" ? info.image.trim() : "",
      full_name: typeof info.full_name === "string" ? info.full_name.trim() : "",
      profession:
        typeof info.profession === "string" ? info.profession.trim() : "",
      email: typeof info.email === "string" ? info.email.trim() : "",
      phone: typeof info.phone === "string" ? info.phone.trim() : "",
      location: typeof info.location === "string" ? info.location.trim() : "",
      linkedin: typeof info.linkedin === "string" ? info.linkedin.trim() : "",
      website: typeof info.website === "string" ? info.website.trim() : "",
    },
    experience: Array.isArray(parsed.experience)
      ? parsed.experience.map((exp) => ({
          company: String(exp?.company || "").trim(),
          position: String(exp?.position || "").trim(),
          start_date: String(exp?.start_date || "").trim(),
          end_date: String(exp?.end_date || "").trim(),
          description: String(exp?.description || "").trim(),
          is_current: Boolean(exp?.is_current),
        }))
      : [],
    project: Array.isArray(parsed.project)
      ? parsed.project.map((proj) => ({
          name: String(proj?.name || "").trim(),
          type: String(proj?.type || "").trim(),
          description: String(proj?.description || "").trim(),
        }))
      : [],
    education: Array.isArray(parsed.education)
      ? parsed.education.map((edu) => ({
          institution: String(edu?.institution || "").trim(),
          degree: String(edu?.degree || "").trim(),
          field: String(edu?.field || "").trim(),
          graduation_date: String(edu?.graduation_date || "").trim(),
          gpa: String(edu?.gpa || "").trim(),
        }))
      : [],
  };
}

// POST: /api/ai/upload-resume
export const uploadResume = async (req, res) => {
  try {
    const { resumeText, title } = req.body;

    if (!resumeText || !String(resumeText).trim()) {
      return res.status(400).json({
        success: false,
        message: "Missing resume text",
      });
    }

    const systemPrompt =
      "You are an expert AI agent that extracts structured resume data accurately. Only put information into a field if it clearly belongs to that field in the resume text. If a field or section is missing, leave it as an empty string \"\" or empty array [].";

    const userPrompt = `Extract data from this resume text and return ONLY valid JSON matching this exact schema (with no markdown or extra text). For dates in experience (start_date, end_date) and education (graduation_date), format as "YYYY-MM" when possible.

Schema:
{
  "professional_summary": "",
  "skills": [""],
  "personal_info": {
    "image": "",
    "full_name": "",
    "profession": "",
    "email": "",
    "phone": "",
    "location": "",
    "linkedin": "",
    "website": ""
  },
  "experience": [
    {
      "company": "",
      "position": "",
      "start_date": "",
      "end_date": "",
      "description": "",
      "is_current": false
    }
  ],
  "project": [
    {
      "name": "",
      "type": "",
      "description": ""
    }
  ],
  "education": [
    {
      "institution": "",
      "degree": "",
      "field": "",
      "graduation_date": "",
      "gpa": ""
    }
  ]
}

Resume text:
${String(resumeText).trim()}`;

    const parsed = await runChatCompletionWithFallback({
      models: getAiModels("OPENAI_MODEL"),
      timeoutMs: 25000,
      requestBody: {
        messages: [
          { role: "system", content: systemPrompt },
          { role: "user", content: userPrompt },
        ],
        response_format: { type: "json_object" },
      },
      transformResponse: (rawContent) => parseAiJson(rawContent),
    });

    const sanitizedData = sanitizeExtractedResume(parsed);

    const activeTemplate = await ResumeTemplate.findOne({ isActive: true })
      .sort({ createdAt: 1 })
      .lean();

    if (!activeTemplate) {
      return res.status(400).json({
        success: false,
        message: "No active resume templates are available right now.",
      });
    }

    const newResume = await Resume.create({
      candidate: req.user._id,
      title: title?.trim() || "Uploaded Resume",
      template: activeTemplate.slug,
      templateLayout: activeTemplate.layoutType,
      accentColor: activeTemplate.defaultAccentColor,
      ...sanitizedData,
    });

    return res.status(201).json({
      success: true,
      message: "Resume uploaded and extracted successfully",
      resumeId: newResume._id,
      resume: newResume,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.message || "Failed to extract resume data",
    });
  }
};
