import multer from "multer";

const storage = multer.memoryStorage();

const RESUME_MIME_TYPES = new Set([
  "application/pdf",
  "application/msword",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
]);
const RESUME_EXTENSIONS = /\.(pdf|doc|docx)$/i;

function createUploadMiddleware({
  maxSizeMb,
  fieldName,
  sizeLabel,
  allowedMimeTypes = null,
  allowedExtensions = null,
  invalidTypeMessage = "Invalid file type",
}) {
  const upload = multer({
    storage,
    limits: { fileSize: maxSizeMb * 1024 * 1024 },
    ...(allowedMimeTypes || allowedExtensions
      ? {
          fileFilter: (req, file, cb) => {
            const matchesMime = allowedMimeTypes?.has(file.mimetype);
            const matchesExt = allowedExtensions?.test(file.originalname || "");
            if (matchesMime || matchesExt) {
              cb(null, true);
            } else {
              const err = new Error(invalidTypeMessage);
              err.statusCode = 400;
              cb(err);
            }
          },
        }
      : {}),
  }).single(fieldName);

  return (req, res, next) => {
    upload(req, res, (error) => {
      if (error instanceof multer.MulterError) {
        const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
        const message =
          error.code === "LIMIT_FILE_SIZE"
            ? `${sizeLabel} must be ${maxSizeMb} MB or smaller`
            : error.message;

        return res.status(status).json({ success: false, message });
      }

      if (error) {
        if (error.statusCode) {
          return res
            .status(error.statusCode)
            .json({ success: false, message: error.message });
        }
        return next(error);
      }

      next();
    });
  };
}

export const handleImageUpload = (maxSizeMb, fieldName) =>
  createUploadMiddleware({
    maxSizeMb,
    fieldName,
    sizeLabel: "Image",
  });

export const handleResumeUpload = (maxSizeMb = 5, fieldName = "resume") =>
  createUploadMiddleware({
    maxSizeMb,
    fieldName,
    sizeLabel: "Resume",
    allowedMimeTypes: RESUME_MIME_TYPES,
    allowedExtensions: RESUME_EXTENSIONS,
    invalidTypeMessage: "Only PDF, DOC, and DOCX resume files are allowed",
  });
