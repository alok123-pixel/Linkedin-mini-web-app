import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import { ExternalLink, FileText, Loader2, Mail, MapPin, UserRound, X } from "lucide-react";
import api from "../../services/api";

const STATUS_OPTIONS = [
  "pending",
  "reviewed",
  "shortlisted",
  "accepted",
  "rejected",
];

function ApplicantsModal({ job, onClose }) {
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updatingId, setUpdatingId] = useState(null);

  useEffect(() => {
    let ignore = false;

    const loadApplications = async () => {
      try {
        const response = await api.get(`/applications/jobs/${job._id}`);
        if (!ignore) {
          setApplications(response.data.applications || []);
        }
      } catch (error) {
        if (!ignore) {
          toast.error(
            error.response?.data?.message ||
              "Unable to load applicants."
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadApplications();
    return () => {
      ignore = true;
    };
  }, [job._id]);

  const handleStatusChange = async (applicationId, newStatus) => {
    try {
      setUpdatingId(applicationId);

      await toast.promise(
        api.patch(`/applications/${applicationId}/status`, {
          status: newStatus,
        }),
        {
          loading: "Updating status...",
          success: "Application status updated",
          error: (error) =>
            error.response?.data?.message || "Failed to update status",
        }
      );

      setApplications((prev) =>
        prev.map((app) =>
          app._id === applicationId ? { ...app, status: newStatus } : app
        )
      );
    } catch (error) {
      console.error("Status update error:", error);
    } finally {
      setUpdatingId(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="max-h-[88vh] w-full max-w-3xl overflow-y-auto rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-5 flex items-center justify-between border-b border-gray-100 pb-4">
          <div>
            <h2 className="text-lg font-bold text-gray-900">
              Applicants — {job.title}
            </h2>
            <p className="text-xs text-gray-500">
              Review candidates and update application status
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

        {loading ? (
          <div className="flex items-center justify-center gap-2 py-12 text-gray-500">
            <Loader2 className="animate-spin" size={20} />
            Loading applicants...
          </div>
        ) : applications.length === 0 ? (
          <div className="py-12 text-center text-sm text-gray-500">
            No candidates have applied to this job yet.
          </div>
        ) : (
          <div className="space-y-4">
            {applications.map((app) => (
              <div
                key={app._id}
                className="rounded-xl border border-gray-200 p-4"
              >
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div className="flex items-start gap-3">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 font-bold text-blue-700">
                      {app.candidateProfile?.profileImage ? (
                        <img
                          src={app.candidateProfile.profileImage}
                          alt={app.candidate?.name || "Candidate"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        app.candidate?.name?.charAt(0)?.toUpperCase() || (
                          <UserRound size={18} />
                        )
                      )}
                    </div>

                    <div>
                      <h3 className="font-bold text-gray-900">
                        {app.candidate?.name || "Candidate"}
                      </h3>
                      <p className="text-xs text-gray-600">
                        {app.candidateProfile?.headline || "Candidate"}
                      </p>

                      <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <Mail size={12} />
                          {app.candidate?.email}
                        </span>

                        {app.candidateProfile?.location && (
                          <span className="flex items-center gap-1">
                            <MapPin size={12} />
                            {app.candidateProfile.location}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <select
                      value={app.status}
                      disabled={updatingId === app._id}
                      onChange={(e) =>
                        handleStatusChange(app._id, e.target.value)
                      }
                      className="rounded-lg border border-gray-200 bg-white px-3 py-1.5 text-xs font-semibold capitalize text-gray-700 outline-none focus:border-blue-500"
                    >
                      {STATUS_OPTIONS.map((statusOption) => (
                        <option key={statusOption} value={statusOption}>
                          {statusOption}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                {app.candidateProfile?.skills?.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {app.candidateProfile.skills.map((skill, idx) => (
                      <span
                        key={`${skill}-${idx}`}
                        className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                )}

                {app.coverLetter && (
                  <p className="mt-3 rounded-lg bg-gray-50 p-3 text-xs leading-relaxed text-gray-600">
                    {app.coverLetter}
                  </p>
                )}

                {(app.resumeUrl || app.resume?._id) && (
                  <div className="mt-3">
                    <a
                      href={app.resumeUrl || `/resumes/${app.resume._id}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 rounded-lg border border-blue-200 bg-blue-50/70 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                    >
                      <FileText size={14} />
                      <span>
                        {app.resumeFileName ||
                          app.resume?.title ||
                          "View Attached Resume"}
                      </span>
                      <ExternalLink size={12} />
                    </a>
                  </div>
                )}

                <p className="mt-2 text-[11px] text-gray-400">
                  Applied on {new Date(app.appliedAt).toLocaleDateString()}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

export default ApplicantsModal;
