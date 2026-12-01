import api from "./api";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
]);

/**
 * Validates and uploads an image file to ImageKit via the backend Multer endpoint.
 * @param {File} file
 * @param {"profile" | "post"} kind
 * @returns {Promise<string>} Hosted ImageKit URL
 */
export async function uploadImageFile(file, kind = "profile") {
  if (!file) {
    throw new Error("No file selected");
  }

  if (!ALLOWED_IMAGE_TYPES.has(file.type)) {
    throw new Error("Only JPG, PNG, WEBP, and GIF images are allowed");
  }

  const maxSizeMB = kind === "post" ? 5 : 2;
  const maxBytes = maxSizeMB * 1024 * 1024;

  if (file.size > maxBytes) {
    throw new Error(`Image size must not exceed ${maxSizeMB}MB`);
  }

  const formData = new FormData();
  formData.append("image", file);

  const endpoint = kind === "post" ? "/upload/post" : "/upload/profile";
  const response = await api.post(endpoint, formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });

  if (!response.data?.url) {
    throw new Error("Image upload did not return a URL");
  }

  return response.data.url;
}
