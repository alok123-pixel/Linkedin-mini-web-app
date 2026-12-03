import { toFile } from "@imagekit/nodejs";
import imagekit from "../config/imagekit.js";

/**
 * Uploads a Multer in-memory file buffer to ImageKit and returns the hosted URL metadata.
 */
export async function uploadBufferToImageKit(file, folder = "/brighter") {
  if (!file || !file.buffer) {
    throw new Error("No file buffer provided");
  }

  const sanitizedName = (file.originalname || "file").replace(
    /[^a-zA-Z0-9._-]/g,
    "_"
  );
  const fileName = `${Date.now()}_${sanitizedName}`;

  const uploadable = await toFile(file.buffer, fileName, {
    type: file.mimetype,
  });

  const response = await imagekit.files.upload({
    file: uploadable,
    fileName,
    folder,
  });

  return {
    url: response.url,
    fileId: response.fileId,
  };
}
