import { uploadBufferToImageKit } from "../utils/imageUpload.js";

function createUploadHandler(folder) {
  return async (req, res, next) => {
    try {
      if (!req.file) {
        return res.status(400).json({
          success: false,
          message: "Please select an image file to upload",
        });
      }

      const uploaded = await uploadBufferToImageKit(req.file, folder);

      return res.status(200).json({
        success: true,
        message: "Image uploaded successfully",
        url: uploaded.url,
        fileId: uploaded.fileId,
      });
    } catch (error) {
      next(error);
    }
  };
}

export const uploadProfileImageController = createUploadHandler(
  "/brighter/profiles"
);
export const uploadPostImageController = createUploadHandler(
  "/brighter/posts"
);
