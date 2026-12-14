import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  FilePenLine,
  Loader2,
  Mail,
  Pencil,
  Plus,
  Trash2,
  UploadCloud,
  X,
} from "lucide-react";

import Navbar from "../../components/layout/Navbar";
import SendResumeEmailModal from "../../components/resume/SendResumeEmailModal";
import api from "../../services/api";
import { useAuth } from "../../context/authContextObject";

const CARD_COLORS = [
  "#9333EA",
  "#3B82F6",
  "#6366F1",
  "#10B981",
  "#EC4899",
];

function ResumeDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [resumes, setResumes] = useState([]);
  const [loading, setLoading] = useState(true);

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [title, setTitle] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [editingResumeId, setEditingResumeId] = useState(null);
  const [editTitle, setEditTitle] = useState("");
  const [emailResume, setEmailResume] = useState(null);

  useEffect(() => {
    let ignore = false;

    const loadResumes = async () => {
      try {
        const response = await api.get("/resumes/my");
        if (!ignore) {
          setResumes(response.data.resumes || []);
        }
      } catch (error) {
        if (!ignore) {
          toast.error(
            error.response?.data?.message || "Unable to load resumes."
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadResumes();
    return () => {
      ignore = true;
    };
  }, []);

  const handleCreateResume = async (e) => {
    e.preventDefault();
    if (!title.trim()) return;

    try {
      setSubmitting(true);
      const response = await toast.promise(
        api.post("/resumes", {
          title: title.trim(),
          personal_info: {
            full_name: user?.name || "",
            email: user?.email || "",
          },
        }),
        {
          loading: "Creating resume...",
          success: "Resume created!",
          error: (error) =>
            error.response?.data?.message || "Unable to create resume.",
        }
      );

      const created = response.data.resume;
      setShowCreateModal(false);
      setTitle("");
      navigate(`/resume-builder/${created._id}`);
    } catch (error) {
      console.error("Create resume error:", error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUploadExisting = async (e) => {
    e.preventDefault();
    if (!selectedFile) {
      toast.error("Please select a resume file first.");
      return;
    }

    try {
      setSubmitting(true);

      const lowerName = selectedFile.name.toLowerCase();
      const fallbackTitle = selectedFile.name.replace(/\.[^/.]+$/, "");
      const resolvedTitle =
        title.trim() || fallbackTitle || "Uploaded Resume";

      if (lowerName.endsWith(".pdf") || lowerName.endsWith(".txt")) {
        let resumeText = "";
        if (lowerName.endsWith(".pdf")) {
          const { default: pdfToText } = await import("react-pdftotext");
          resumeText = await pdfToText(selectedFile);
        } else {
          resumeText = await selectedFile.text();
        }

        if (!resumeText || !resumeText.trim()) {
          toast.error("Could not extract readable text from this file.");
          return;
        }

        const response = await toast.promise(
          api.post("/ai/upload-resume", {
            title: resolvedTitle,
            resumeText,
          }),
          {
            loading: "Extracting resume details with AI...",
            success: "Resume extracted and saved!",
            error: (error) =>
              error.response?.data?.message ||
              "Unable to extract resume data.",
          }
        );

        const resumeId = response.data.resumeId || response.data.resume?._id;
        setShowUploadModal(false);
        setTitle("");
        setSelectedFile(null);
        navigate(`/resume-builder/${resumeId}`);
        return;
      }

      let parsedData = {};
      if (lowerName.endsWith(".json")) {
        try {
          const text = await selectedFile.text();
          const json = JSON.parse(text);
          parsedData = {
            professional_summary: json.professional_summary || "",
            skills: Array.isArray(json.skills) ? json.skills : [],
            personal_info: json.personal_info || {},
            experience: Array.isArray(json.experience) ? json.experience : [],
            project: Array.isArray(json.project) ? json.project : [],
            education: Array.isArray(json.education) ? json.education : [],
          };
        } catch {
          // Fall back to empty template with title
        }
      }

      const response = await toast.promise(
        api.post("/resumes", {
          title: resolvedTitle,
          ...parsedData,
        }),
        {
          loading: "Uploading resume...",
          success: "Resume uploaded!",
          error: (error) =>
            error.response?.data?.message || "Unable to upload resume.",
        }
      );

      const created = response.data.resume;
      setShowUploadModal(false);
      setTitle("");
      setSelectedFile(null);
      navigate(`/resume-builder/${created._id}`);
    } catch (error) {
      console.error("Upload resume error:", error);
    } finally {
      setSubmitting(false);
    }
  };

  const handleRenameSubmit = async (e) => {
    e.preventDefault();
    if (!editingResumeId || !editTitle.trim()) return;

    try {
      const response = await toast.promise(
        api.put(`/resumes/${editingResumeId}`, { title: editTitle.trim() }),
        {
          loading: "Updating title...",
          success: "Title updated",
          error: (error) =>
            error.response?.data?.message || "Unable to rename resume.",
        }
      );

      const updated = response.data.resume;
      setResumes((prev) =>
        prev.map((r) => (r._id === updated._id ? updated : r))
      );
      setEditingResumeId(null);
      setEditTitle("");
    } catch (error) {
      console.error("Rename error:", error);
    }
  };

  const handleDelete = async (resumeId) => {
    if (!window.confirm("Are you sure you want to delete this resume?")) return;

    try {
      await toast.promise(api.delete(`/resumes/${resumeId}`), {
        loading: "Deleting resume...",
        success: "Resume deleted",
        error: (error) =>
          error.response?.data?.message || "Unable to delete resume.",
      });

      setResumes((prev) => prev.filter((r) => r._id !== resumeId));
    } catch (error) {
      console.error("Delete resume error:", error);
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f5f8]">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8">
        <p className="mb-6 bg-gradient-to-r from-slate-600 to-slate-700 bg-clip-text text-2xl font-medium text-transparent sm:hidden">
          Welcome, {user?.name}
        </p>

        {/* Top Create / Upload Cards */}
        <div className="flex gap-4">
          <button
            type="button"
            onClick={() => {
              setTitle("");
              setShowCreateModal(true);
            }}
            className="group flex h-48 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white text-slate-600 transition-all duration-300 hover:border-indigo-500 hover:shadow-lg sm:max-w-36"
          >
            <Plus className="size-11 rounded-full bg-gradient-to-br from-indigo-300 to-indigo-500 p-2.5 text-white transition-all duration-300 group-hover:scale-105" />
            <p className="text-sm transition-all duration-300 group-hover:text-indigo-600">
              Create Resume
            </p>
          </button>

          <button
            type="button"
            onClick={() => {
              setTitle("");
              setSelectedFile(null);
              setShowUploadModal(true);
            }}
            className="group flex h-48 w-full flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white text-slate-600 transition-all duration-300 hover:border-purple-500 hover:shadow-lg sm:max-w-36"
          >
            <UploadCloud className="size-11 rounded-full bg-gradient-to-br from-purple-300 to-purple-500 p-2.5 text-white transition-all duration-300 group-hover:scale-105" />
            <p className="text-sm transition-all duration-300 group-hover:text-purple-600">
              Upload Existing
            </p>
          </button>
        </div>

        <hr className="my-6 border-slate-300 sm:w-[305px]" />

        {/* Existing Resumes Grid */}
        {loading ? (
          <div className="flex items-center gap-2 py-8 text-sm text-gray-500">
            <Loader2 className="size-4 animate-spin" />
            Loading your resumes...
          </div>
        ) : resumes.length > 0 ? (
          <div className="grid grid-cols-2 gap-4 sm:flex sm:flex-wrap">
            {resumes.map((resume, index) => {
              const baseColor = CARD_COLORS[index % CARD_COLORS.length];

              return (
                <div
                  key={resume._id}
                  onClick={() => navigate(`/resume-builder/${resume._id}`)}
                  className="group relative flex h-48 w-full cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border transition-all duration-300 hover:shadow-lg sm:max-w-36"
                  style={{
                    background: `linear-gradient(135deg, ${baseColor}10, ${baseColor}40)`,
                    borderColor: `${baseColor}40`,
                  }}
                >
                  <FilePenLine
                    className="size-7 transition-all group-hover:scale-105"
                    style={{ color: baseColor }}
                  />

                  <p
                    className="px-2 text-center text-sm font-medium transition-all group-hover:scale-105"
                    style={{ color: baseColor }}
                  >
                    {resume.title}
                  </p>

                  <p
                    className="absolute bottom-1.5 px-2 text-center text-[11px] text-slate-400 transition-all duration-300 group-hover:text-slate-600"
                    style={{ color: `${baseColor}99` }}
                  >
                    Updated on{" "}
                    {new Date(resume.updatedAt || resume.createdAt).toLocaleDateString()}
                  </p>

                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="absolute right-1 top-1 hidden items-center group-hover:flex"
                  >
                    <button
                      type="button"
                      onClick={() => setEmailResume(resume)}
                      className="rounded p-1.5 text-slate-700 transition-colors hover:bg-white/60"
                      title="Send resume via email"
                    >
                      <Mail className="size-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDelete(resume._id)}
                      className="rounded p-1.5 text-slate-700 transition-colors hover:bg-white/60"
                      title="Delete resume"
                    >
                      <Trash2 className="size-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => {
                        setEditingResumeId(resume._id);
                        setEditTitle(resume.title);
                      }}
                      className="rounded p-1.5 text-slate-700 transition-colors hover:bg-white/60"
                      title="Rename resume"
                    >
                      <Pencil className="size-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="text-sm text-gray-500">
            No resumes created yet. Click &quot;Create Resume&quot; or &quot;Upload Existing&quot; to get started.
          </p>
        )}

        {/* Create Resume Modal */}
        {showCreateModal && (
          <div
            onClick={() => setShowCreateModal(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          >
            <form
              onSubmit={handleCreateResume}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-sm rounded-xl bg-white p-6 shadow-xl"
            >
              <h2 className="mb-4 text-xl font-bold text-slate-800">
                Create a Resume
              </h2>

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter resume title"
                required
                className="mb-4 w-full rounded-lg border border-slate-300 px-4 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />

              <button
                type="submit"
                disabled={submitting}
                className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700 disabled:opacity-50"
              >
                {submitting ? "Creating..." : "Create Resume"}
              </button>

              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
              >
                <X className="size-5" />
              </button>
            </form>
          </div>
        )}

        {/* Upload Existing Resume Modal */}
        {showUploadModal && (
          <div
            onClick={() => setShowUploadModal(false)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          >
            <form
              onSubmit={handleUploadExisting}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-sm rounded-xl bg-white p-6 shadow-xl"
            >
              <h2 className="mb-4 text-xl font-bold text-slate-800">
                Upload Existing Resume
              </h2>

              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Enter resume title (optional)"
                className="mb-4 w-full rounded-lg border border-slate-300 px-4 py-2 text-sm outline-none focus:border-purple-500 focus:ring-2 focus:ring-purple-100"
              />

              <label
                htmlFor="resume-upload-input"
                className="mb-4 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border border-dashed border-slate-400 p-6 py-8 text-slate-400 transition-colors hover:border-purple-500 hover:text-purple-600"
              >
                {selectedFile ? (
                  <p className="text-sm font-medium text-purple-600">
                    {selectedFile.name}
                  </p>
                ) : (
                  <>
                    <UploadCloud className="size-12 stroke-1" />
                    <p className="text-sm">Select PDF, TXT, or JSON resume</p>
                  </>
                )}

                <input
                  id="resume-upload-input"
                  type="file"
                  accept=".pdf,.txt,.json"
                  onChange={(e) => setSelectedFile(e.target.files?.[0] || null)}
                  hidden
                />
              </label>

              <button
                type="submit"
                disabled={submitting}
                className="flex w-full items-center justify-center gap-2 rounded-lg bg-purple-600 py-2 text-sm font-semibold text-white transition-colors hover:bg-purple-700 disabled:opacity-50"
              >
                {submitting && <Loader2 className="size-4 animate-spin" />}
                {submitting ? "Extracting & Uploading..." : "Upload Resume"}
              </button>

              <button
                type="button"
                onClick={() => setShowUploadModal(false)}
                className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
              >
                <X className="size-5" />
              </button>
            </form>
          </div>
        )}

        {/* Rename Resume Modal */}
        {editingResumeId && (
          <div
            onClick={() => setEditingResumeId(null)}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
          >
            <form
              onSubmit={handleRenameSubmit}
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-sm rounded-xl bg-white p-6 shadow-xl"
            >
              <h2 className="mb-4 text-xl font-bold text-slate-800">
                Edit Resume Title
              </h2>

              <input
                type="text"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder="Enter resume title"
                required
                className="mb-4 w-full rounded-lg border border-slate-300 px-4 py-2 text-sm outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-100"
              />

              <button
                type="submit"
                className="w-full rounded-lg bg-indigo-600 py-2 text-sm font-semibold text-white transition-colors hover:bg-indigo-700"
              >
                Update
              </button>

              <button
                type="button"
                onClick={() => setEditingResumeId(null)}
                className="absolute right-4 top-4 text-slate-400 hover:text-slate-600"
              >
                <X className="size-5" />
              </button>
            </form>
          </div>
        )}

        {emailResume && (
          <SendResumeEmailModal
            resume={emailResume}
            senderName={user?.name}
            onClose={() => setEmailResume(null)}
          />
        )}
      </main>
    </div>
  );
}

export default ResumeDashboard;
