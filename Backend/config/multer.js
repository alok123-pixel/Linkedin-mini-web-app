import multer from "multer";

const storage = multer.memoryStorage();

export const handleImageUpload = (maxSizeMb, fieldName) => {
  const upload = multer({
    storage,
    limits: { fileSize: maxSizeMb * 1024 * 1024 },
  }).single(fieldName);

  return (req, res, next) => {
    upload(req, res, (error) => {
      if (error instanceof multer.MulterError) {
        const status = error.code === "LIMIT_FILE_SIZE" ? 413 : 400;
        const message =
          error.code === "LIMIT_FILE_SIZE"
            ? `Image must be ${maxSizeMb} MB or smaller`
            : error.message;

        return res.status(status).json({ success: false, message });
      }

      if (error) return next(error);
      next();
    });
  };
};
