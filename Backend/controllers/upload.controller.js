import { uploadBufferToImageKit } from "../utils/imageUpload.js";

function createUploadHandler(folder, emptyMessage = "Please select a file to upload", successMessage = "File uploaded successfully") {
  return async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: emptyMessage,
        });
      }

      const uploaded = await uploadBufferToImageKit(req.file, folder);

      return res.status(200).json({
        success: true,
        message: successMessage,
        url: uploaded.url,
        fileId: uploaded.fileId,
        fileName: req.file.originalname,
      });
    } catch (error) {
      next(error);
    }
  };
}

export const uploadProfileImageController = createUploadHandler(
  "/brighter/profiles",
  "Please select an image file to upload",
  "Image uploaded successfully"
);

export const uploadPostImageController = createUploadHandler(
  "/brighter/posts",
  "Please select an image file to upload",
  "Image uploaded successfully"
);

export const uploadResumeFileController = createUploadHandler(
  "/brighter/resumes",
  "Please select a resume file to upload",
  "Resume uploaded successfully"
);
