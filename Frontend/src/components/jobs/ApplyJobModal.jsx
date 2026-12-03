import { useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  ExternalLink,
  FileText,
  Loader2,
  Send,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";
import { uploadResumeFile } from "../../services/uploadResume";

function formatFileSize(bytes) {
  if (!bytes) return "";
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function ApplyJobModal({ job, submitting, onClose, onSubmit }) {
  const [coverLetter, setCoverLetter] = useState("");
  const [resumeUrl, setResumeUrl] = useState("");
  const [resumeFileName, setResumeFileName] = useState("");
  const [resumeFileSize, setResumeFileSize] = useState(0);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [dragActive, setDragActive] = useState(false);

  const fileInputRef = useRef(null);

  const processSelectedFile = async (file) => {
    if (!file) return;

    setUploadingResume(true);
    setResumeFileName(file.name);
    setResumeFileSize(file.size);

    try {
      const uploaded = await uploadResumeFile(file);
      setResumeUrl(uploaded.url);
      setResumeFileName(uploaded.fileName || file.name);
      toast.success("Resume uploaded");
    } catch (error) {
      setResumeUrl("");
      setResumeFileName("");
      setResumeFileSize(0);
      toast.error(
        error.response?.data?.message ||
          error.message ||
          "Failed to upload resume"
      );
    } finally {
      setUploadingResume(false);
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  const handleFileChange = (event) => {
    const file = event.target.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setDragActive(false);
    if (uploadingResume) return;

    const file = event.dataTransfer.files?.[0];
    if (file) {
      processSelectedFile(file);
    }
  };

  const handleRemoveResume = () => {
    setResumeUrl("");
    setResumeFileName("");
    setResumeFileSize(0);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleSubmit = (event) => {
    event.preventDefault();
    if (uploadingResume) return;

    onSubmit({
      coverLetter: coverLetter.trim(),
      ...(resumeUrl ? { resumeUrl, resumeFileName } : {}),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Apply for {job.title}
            </h2>
            <p className="text-xs text-gray-500">
              {job.companyProfile?.companyName || job.company?.name} ·{" "}
              {job.location}
            </p>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <X size={20} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          {/* Upload Resume Dropzone */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Upload Resume (Optional)
            </label>

            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
              onChange={handleFileChange}
              className="hidden"
            />

            {!resumeFileName && !uploadingResume ? (
              <div
                role="button"
                tabIndex={0}
                onClick={() => fileInputRef.current?.click()}
                onKeyDown={(event) => {
                  if (event.key === "Enter" || event.key === " ") {
                    event.preventDefault();
                    fileInputRef.current?.click();
                  }
                }}
                onDragOver={(event) => {
                  event.preventDefault();
                  setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
                className={`group flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-6 text-center transition ${
                  dragActive
                    ? "border-blue-500 bg-blue-50/70"
                    : "border-gray-200 bg-gray-50/70 hover:border-blue-400 hover:bg-blue-50/40"
                }`}
              >
                <div className="mb-2.5 flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 text-blue-600 transition group-hover:scale-105">
                  <UploadCloud size={22} />
                </div>
                <p className="text-sm font-semibold text-gray-800">
                  Click to upload or drag &amp; drop
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  PDF, DOC, or DOCX (max 5MB)
                </p>
              </div>
            ) : (
              <div
                className={`flex items-center justify-between gap-3 rounded-2xl border p-3.5 ${
                  uploadingResume
                    ? "border-blue-200 bg-blue-50/50"
                    : "border-emerald-200 bg-emerald-50/50"
                }`}
              >
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${
                      uploadingResume
                        ? "bg-blue-100 text-blue-600"
                        : "bg-emerald-100 text-emerald-600"
                    }`}
                  >
                    {uploadingResume ? (
                      <Loader2 size={19} className="animate-spin" />
                    ) : (
                      <FileText size={19} />
                    )}
                  </div>

                  <div className="min-w-0">
                    <p className="truncate text-sm font-semibold text-gray-900">
                      {resumeFileName}
                    </p>
                    <div className="mt-0.5 flex items-center gap-2 text-xs">
                      {resumeFileSize > 0 && (
                        <span className="text-gray-500">
                          {formatFileSize(resumeFileSize)}
                        </span>
                      )}
                      {uploadingResume ? (
                        <span className="font-medium text-blue-600">
                          Uploading...
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                          <CheckCircle2 size={12} />
                          Ready to submit
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {!uploadingResume && (
                  <div className="flex shrink-0 items-center gap-1">
                    {resumeUrl && (
                      <a
                        href={resumeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        title="Preview uploaded resume"
                        className="rounded-lg p-2 text-blue-600 transition hover:bg-blue-100"
                      >
                        <ExternalLink size={16} />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={handleRemoveResume}
                      title="Remove resume"
                      aria-label="Remove resume"
                      className="rounded-lg p-2 text-gray-500 transition hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Cover Letter */}
          <div>
            <label className="mb-2 block text-sm font-semibold text-gray-700">
              Cover Letter (Optional)
            </label>

            <textarea
              value={coverLetter}
              onChange={(event) => setCoverLetter(event.target.value)}
              maxLength={3000}
              rows={5}
              placeholder="Write a brief note explaining why you're a great fit..."
              className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-gray-200 px-4 py-2 text-sm font-semibold text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </button>

            <button
              type="submit"
              disabled={submitting || uploadingResume}
              className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              <Send size={15} />
              {submitting
                ? "Submitting..."
                : uploadingResume
                  ? "Uploading Resume..."
                  : "Submit Application"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default ApplyJobModal;
