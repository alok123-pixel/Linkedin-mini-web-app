import api from "./api";

const ALLOWED_RESUME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);

const ALLOWED_EXTENSIONS = /\.(pdf|doc|docx)$/i;
const MAX_RESUME_SIZE_MB = 5;

/**
 * Validates and uploads a resume document (PDF/DOC/DOCX) to ImageKit via Multer.
 * @param {File} file
 * @returns {Promise<{ url: string, fileName: string }>}
 */
export async function uploadResumeFile(file) {
  if (!file) {
    throw new Error("Please select a resume file");
  }

  const hasValidType =
    ALLOWED_RESUME_TYPES.has(file.type) ||
    ALLOWED_EXTENSIONS.test(file.name || "");

  if (!hasValidType) {
    throw new Error("Only PDF, DOC, and DOCX files are allowed");
  }

  if (file.size > MAX_RESUME_SIZE_MB * 1024 * 1024) {
    throw new Error(`Resume size must not exceed ${MAX_RESUME_SIZE_MB}MB`);
  }

  const formData = new FormData();
  formData.append("resume", file);

  const response = await api.post("/upload/resume", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  if (!response.data?.url) {
    throw new Error("Resume upload did not return a URL");
  }

  return {
    url: response.data.url,
    fileName: response.data.fileName || file.name,
  };
}
