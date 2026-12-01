import { useId, useState } from "react";
import toast from "react-hot-toast";
import { Image, Loader2, Upload, X } from "lucide-react";
import { uploadImageFile } from "../services/uploadImage";

function ImageUploadField({
  label = "Image",
  value = "",
  onChange,
  onUploadingChange,
  kind = "profile",
  placeholder = "Paste image URL or upload a file...",
  showPreview = true,
}) {
  const inputId = useId();
  const [uploading, setUploading] = useState(false);

  const maxSizeMB = kind === "post" ? 5 : 2;

  const handleFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    try {
      setUploading(true);
      onUploadingChange?.(true);

      const url = await toast.promise(uploadImageFile(file, kind), {
        loading: "Uploading image...",
        success: "Image uploaded!",
        error: (err) =>
          err.response?.data?.message ||
          err.message ||
          "Unable to upload image.",
      });

      onChange(url);
    } catch (error) {
      console.error("Image upload error:", error);
    } finally {
      setUploading(false);
      onUploadingChange?.(false);
    }
  };

  return (
    <div className="space-y-2.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <label className="flex items-center gap-2 text-sm font-semibold text-gray-700">
          <Image size={17} className="text-blue-600" />
          <span>{label}</span>
          <span className="text-xs font-normal text-gray-400">
            (Max {maxSizeMB}MB)
          </span>
        </label>

        <label
          htmlFor={inputId}
          className={`inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100 ${
            uploading ? "pointer-events-none opacity-60" : ""
          }`}
        >
          {uploading ? (
            <Loader2 size={14} className="animate-spin" />
          ) : (
            <Upload size={14} />
          )}
          {uploading ? "Uploading..." : "Upload Image"}
          <input
            id={inputId}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            onChange={handleFileChange}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>

      <div className="flex items-center gap-2 rounded-xl border border-gray-200 px-3 transition focus-within:border-blue-400 focus-within:ring-4 focus-within:ring-blue-50">
        <Image size={17} className="shrink-0 text-gray-400" />

        <input
          type="url"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="w-full bg-transparent py-2.5 text-sm text-gray-700 outline-none placeholder:text-gray-400"
        />

        {value && (
          <button
            type="button"
            onClick={() => onChange("")}
            className="rounded-full p-1 text-gray-400 hover:bg-gray-100 hover:text-red-500"
            aria-label="Remove image"
          >
            <X size={16} />
          </button>
        )}
      </div>

      {showPreview && value && (
        <div className="relative overflow-hidden rounded-xl border border-gray-200">
          <img
            src={value}
            alt="Preview"
            className="max-h-60 w-full object-cover"
          />
        </div>
      )}
    </div>
  );
}

export default ImageUploadField;
