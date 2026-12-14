import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  BriefcaseBusiness,
  ExternalLink,
  FileText,
  Loader2,
  MapPin,
  Plus,
  RotateCcw,
  Search,
} from "lucide-react";

import JobCard from "../../components/jobs/JobCard";
import JobFormModal from "../../components/jobs/JobFormModal";
import ApplyJobModal from "../../components/jobs/ApplyJobModal";
import ApplicantsModal from "../../components/jobs/ApplicantsModal";
import {
  DEPARTMENT_GROUPS,
  EXPERIENCE_FILTER_OPTIONS,
  SALARY_FILTER_OPTIONS,
} from "../../components/jobs/jobConstants";
import api from "../../services/api";
import { useAuth } from "../../context/authContextObject";
import { useDebounce } from "../../hooks/useDebounce";

const APPLICATION_BADGE_STYLES = {
  pending: "bg-amber-50 text-amber-700",
  reviewed: "bg-blue-50 text-blue-700",
  shortlisted: "bg-indigo-50 text-indigo-700",
  accepted: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-600",
};

function Jobs() {
  const { user } = useAuth();
  const isCompany = user?.role === "company";
  const isCandidate = user?.role === "candidate";
  const [searchParams] = useSearchParams();
  const urlSearch = searchParams.get("search") || "";

  const [activeTab, setActiveTab] = useState(
    isCompany ? "my-jobs" : "browse"
  );

  const [jobs, setJobs] = useState([]);
  const [browsePage, setBrowsePage] = useState(1);
  const [browseTotalPages, setBrowseTotalPages] = useState(1);
  const [loadingMoreBrowse, setLoadingMoreBrowse] = useState(false);
  const [myJobs, setMyJobs] = useState([]);
  const [myApplications, setMyApplications] = useState([]);
  const [loading, setLoading] = useState(true);

  const [search, setSearch] = useState(urlSearch);
  const [employmentType, setEmploymentType] = useState("");
  const [locationFilter, setLocationFilter] = useState("");
  const [departmentFilter, setDepartmentFilter] = useState("");
  const [minSalaryFilter, setMinSalaryFilter] = useState("");
  const [experienceFilter, setExperienceFilter] = useState("");

  const debouncedSearch = useDebounce(search, 300);
  const debouncedLocation = useDebounce(locationFilter, 300);

  const hasActiveJobFilters =
    Boolean(search.trim()) ||
    Boolean(employmentType) ||
    Boolean(locationFilter.trim()) ||
    Boolean(departmentFilter) ||
    Boolean(minSalaryFilter) ||
    Boolean(experienceFilter);

  const handleClearFilters = () => {
    setSearch("");
    setEmploymentType("");
    setLocationFilter("");
    setDepartmentFilter("");
    setMinSalaryFilter("");
    setExperienceFilter("");
  };

  useEffect(() => {
    if (urlSearch) {
      Promise.resolve().then(() => {
        setSearch(urlSearch);
        setActiveTab("browse");
      });
    }
  }, [urlSearch]);

  // Modals
  const [showJobForm, setShowJobForm] = useState(false);
  const [editingJob, setEditingJob] = useState(null);
  const [savingJob, setSavingJob] = useState(false);

  const [applyingJob, setApplyingJob] = useState(null);
  const [submittingApplication, setSubmittingApplication] = useState(false);

  const [selectedJobForApplicants, setSelectedJobForApplicants] =
    useState(null);

  const buildBrowseParams = useCallback(
    (targetPage = 1) => {
      const params = { page: targetPage, limit: 12 };
      if (debouncedSearch.trim()) params.search = debouncedSearch.trim();
      if (employmentType) params.employmentType = employmentType;
      if (debouncedLocation.trim()) params.location = debouncedLocation.trim();
      if (departmentFilter) params.department = departmentFilter;
      if (minSalaryFilter) params.minSalary = minSalaryFilter;
      if (experienceFilter) params.candidateExperience = experienceFilter;
      return params;
    },
    [
      debouncedSearch,
      employmentType,
      debouncedLocation,
      departmentFilter,
      minSalaryFilter,
      experienceFilter,
    ]
  );

  const fetchBrowseJobs = useCallback(async () => {
    const response = await api.get("/jobs", {
      params: buildBrowseParams(1),
    });
    setJobs(response.data.jobs || []);
    setBrowsePage(response.data.pagination?.page || 1);
    setBrowseTotalPages(response.data.pagination?.totalPages || 1);
  }, [buildBrowseParams]);

  const handleLoadMoreJobs = async () => {
    if (loadingMoreBrowse || browsePage >= browseTotalPages) return;

    const nextPage = browsePage + 1;
    setLoadingMoreBrowse(true);
    try {
      const response = await api.get("/jobs", {
        params: buildBrowseParams(nextPage),
      });
      const nextJobs = response.data.jobs || [];
      setJobs((prev) => {
        const existingIds = new Set(prev.map((item) => item._id));
        const incoming = nextJobs.filter((item) => !existingIds.has(item._id));
        return [...prev, ...incoming];
      });
      setBrowsePage(response.data.pagination?.page || nextPage);
      setBrowseTotalPages(
        response.data.pagination?.totalPages || browseTotalPages
      );
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Unable to load more jobs."
      );
    } finally {
      setLoadingMoreBrowse(false);
    }
  };

  const fetchCompanyJobs = useCallback(async () => {
    const response = await api.get("/jobs/my");
    setMyJobs(response.data.jobs || []);
  }, []);

  const fetchCandidateApplications = useCallback(async () => {
    const response = await api.get("/applications/my");
    setMyApplications(response.data.applications || []);
  }, []);

  useEffect(() => {
    let ignore = false;
    const controller = new AbortController();

    const loadData = async () => {
      try {
        if (activeTab === "browse") {
          const response = await api.get("/jobs", {
            params: buildBrowseParams(1),
            signal: controller.signal,
          });
          if (!ignore) {
            setJobs(response.data.jobs || []);
            setBrowsePage(response.data.pagination?.page || 1);
            setBrowseTotalPages(response.data.pagination?.totalPages || 1);
          }
        } else if (activeTab === "my-jobs" && isCompany) {
          const response = await api.get("/jobs/my", {
            signal: controller.signal,
          });
          if (!ignore) setMyJobs(response.data.jobs || []);
        } else if (activeTab === "applications" && isCandidate) {
          const response = await api.get("/applications/my", {
            signal: controller.signal,
          });
          if (!ignore) setMyApplications(response.data.applications || []);
        }
      } catch (error) {
        if (!ignore && error?.code !== "ERR_CANCELED") {
          toast.error(
            error.response?.data?.message || "Unable to load jobs data."
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadData();

    return () => {
      ignore = true;
      controller.abort();
    };
  }, [activeTab, buildBrowseParams, isCandidate, isCompany]);

  const handleSaveJob = async (payload) => {
    try {
      setSavingJob(true);

      const request = editingJob
        ? api.put(`/jobs/${editingJob._id}`, payload)
        : api.post("/jobs", payload);

      await toast.promise(request, {
        loading: editingJob ? "Updating job..." : "Posting job...",
        success: editingJob
          ? "Job updated successfully!"
          : "Job posted successfully!",
        error: (error) =>
          error.response?.data?.message || "Unable to save job.",
      });

      setShowJobForm(false);
      setEditingJob(null);
      await Promise.all([
        fetchCompanyJobs(),
        activeTab === "browse" ? fetchBrowseJobs() : Promise.resolve(),
      ]);
    } catch (error) {
      console.error("Save job error:", error);
    } finally {
      setSavingJob(false);
    }
  };

  const handleDeleteJob = async (jobId) => {
    if (!window.confirm("Are you sure you want to delete this job?")) return;

    try {
      await toast.promise(api.delete(`/jobs/${jobId}`), {
        loading: "Deleting job...",
        success: "Job deleted",
        error: (error) =>
          error.response?.data?.message || "Unable to delete job.",
      });

      setMyJobs((prev) => prev.filter((job) => job._id !== jobId));
    } catch (error) {
      console.error("Delete job error:", error);
    }
  };

  const handleApplySubmit = async (payload) => {
    if (!applyingJob) return;

    try {
      setSubmittingApplication(true);

      await toast.promise(
        api.post(`/applications/jobs/${applyingJob._id}`, payload),
        {
          loading: "Submitting application...",
          success: "Application submitted!",
          error: (error) =>
            error.response?.data?.message || "Unable to apply.",
        }
      );

      setApplyingJob(null);
      await Promise.all([fetchBrowseJobs(), fetchCandidateApplications()]);
    } catch (error) {
      console.error("Apply error:", error);
    } finally {
      setSubmittingApplication(false);
    }
  };

  const switchTab = (nextTab) => {
    setLoading(true);
    setActiveTab(nextTab);
  };

  return (
    <>
      {/* Main Content */}
      <div className="min-w-0 space-y-5 md:col-span-8 lg:col-span-9">
          {/* Header & Tabs */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
            <div>
              <h1 className="flex items-center gap-2 text-xl font-bold text-gray-900">
                <BriefcaseBusiness size={22} className="text-blue-600" />
                Jobs & Opportunities
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                {isCompany
                  ? "Post openings, review applicants, and manage hiring."
                  : "Discover active openings and track your applications."}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {isCompany && (
                <>
                  <button
                    type="button"
                    onClick={() => switchTab("my-jobs")}
                    className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                      activeTab === "my-jobs"
                        ? "bg-blue-50 text-blue-700"
                        : "text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    Manage Jobs
                  </button>

                  <button
                    type="button"
                    onClick={() => switchTab("browse")}
                    className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                      activeTab === "browse"
                        ? "bg-blue-50 text-blue-700"
                        : "text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    Job Board
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      setEditingJob(null);
                      setShowJobForm(true);
                    }}
                    className="flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700"
                  >
                    <Plus size={16} />
                    Post a Job
                  </button>
                </>
              )}

              {isCandidate && (
                <>
                  <button
                    type="button"
                    onClick={() => switchTab("browse")}
                    className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                      activeTab === "browse"
                        ? "bg-blue-50 text-blue-700"
                        : "text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    Browse Jobs
                  </button>

                  <button
                    type="button"
                    onClick={() => switchTab("applications")}
                    className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                      activeTab === "applications"
                        ? "bg-blue-50 text-blue-700"
                        : "text-gray-600 hover:bg-gray-100"
                    }`}
                  >
                    My Applications
                  </button>
                </>
              )}
            </div>
          </div>

          {/* Search & Multi-Filter Bar (Browse tab) */}
          {activeTab === "browse" && (
            <div className="space-y-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div className="flex items-center gap-2 rounded-xl bg-gray-100 px-3.5 py-2.5">
                  <Search size={17} className="shrink-0 text-gray-500" />
                  <input
                    type="text"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search by job title, skill, or keyword..."
                    className="w-full bg-transparent text-sm text-gray-700 outline-none placeholder:text-gray-500"
                  />
                </div>

                <div className="flex items-center gap-2 rounded-xl bg-gray-100 px-3.5 py-2.5">
                  <MapPin size={17} className="shrink-0 text-gray-500" />
                  <input
                    type="text"
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                    placeholder="Filter by location (e.g. Bengaluru, Remote)..."
                    className="w-full bg-transparent text-sm text-gray-700 outline-none placeholder:text-gray-500"
                  />
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <select
                  value={departmentFilter}
                  onChange={(e) => setDepartmentFilter(e.target.value)}
                  aria-label="Filter by department"
                  className="min-w-[200px] flex-1 rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-700 outline-none focus:border-blue-500"
                >
                  <option value="">All Departments (IT &amp; Non-IT)</option>
                  {DEPARTMENT_GROUPS.map((group) => (
                    <optgroup key={group.label} label={group.label}>
                      {group.options.map((dept) => (
                        <option key={dept} value={dept}>
                          {dept}
                        </option>
                      ))}
                    </optgroup>
                  ))}
                </select>

                <select
                  value={minSalaryFilter}
                  onChange={(e) => setMinSalaryFilter(e.target.value)}
                  aria-label="Filter by minimum salary"
                  className="rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-700 outline-none focus:border-blue-500"
                >
                  {SALARY_FILTER_OPTIONS.map((opt) => (
                    <option key={opt.value || "any"} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <select
                  value={employmentType}
                  onChange={(e) => setEmploymentType(e.target.value)}
                  aria-label="Filter by employment type"
                  className="rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-700 outline-none focus:border-blue-500"
                >
                  <option value="">All Types</option>
                  <option value="full-time">Full-time</option>
                  <option value="part-time">Part-time</option>
                  <option value="internship">Internship</option>
                  <option value="contract">Contract</option>
                </select>

                <select
                  value={experienceFilter}
                  onChange={(e) => setExperienceFilter(e.target.value)}
                  aria-label="Filter by experience"
                  className="rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm font-medium text-gray-700 outline-none focus:border-blue-500"
                >
                  <option value="">All Experience Levels</option>
                  {EXPERIENCE_FILTER_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>

                {hasActiveJobFilters && (
                  <button
                    type="button"
                    onClick={handleClearFilters}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3.5 py-2.5 text-xs font-semibold text-gray-600 transition hover:bg-gray-50 hover:text-gray-900"
                  >
                    <RotateCcw size={14} />
                    Reset
                  </button>
                )}
              </div>
            </div>
          )}

          {isCompany &&
            (activeTab === "my-jobs" || activeTab === "browse") &&
            !user?.isVerified && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50 px-5 py-3.5 text-xs leading-relaxed text-amber-800 shadow-sm">
              <strong>Pending Admin Verification:</strong> You can post and
              manage jobs here, but candidates can only view and apply to your
              job postings after an admin verifies your company account.
            </div>
          )}

          {/* Content Area */}
          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white py-16 text-gray-500 shadow-sm">
              <Loader2 className="animate-spin" size={20} />
              Loading...
            </div>
          ) : activeTab === "my-jobs" && isCompany ? (
            myJobs.length > 0 ? (
              <div className="space-y-4">
                {myJobs.map((job) => (
                  <JobCard
                    key={job._id}
                    job={job}
                    isCompanyOwner
                    onEdit={(selected) => {
                      setEditingJob(selected);
                      setShowJobForm(true);
                    }}
                    onDelete={handleDeleteJob}
                    onViewApplicants={setSelectedJobForApplicants}
                  />
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center shadow-sm">
                <p className="text-base font-semibold text-gray-800">
                  No jobs posted yet
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  Click "Post a Job" to publish your first opening.
                </p>
              </div>
            )
          ) : activeTab === "applications" && isCandidate ? (
            myApplications.length > 0 ? (
              <div className="space-y-4">
                {myApplications.map((app) => (
                  <div
                    key={app._id}
                    className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                      <div>
                        <h3 className="text-base font-bold text-gray-900">
                          {app.job?.title || "Job"}
                        </h3>
                        <p className="text-sm text-gray-600">
                          {app.companyProfile?.companyName ||
                            app.job?.company?.name ||
                            "Company"}{" "}
                          · {app.job?.location}
                        </p>
                      </div>

                      <span
                        className={`w-fit rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                          APPLICATION_BADGE_STYLES[app.status] ||
                          "bg-gray-100 text-gray-600"
                        }`}
                      >
                        {app.status}
                      </span>
                    </div>

                    {app.coverLetter && (
                      <p className="mt-3 rounded-xl bg-gray-50 p-3 text-xs text-gray-600">
                        {app.coverLetter}
                      </p>
                    )}

                    {(app.resumeUrl || app.resume) && (
                      <div className="mt-3">
                        <a
                          href={app.resumeUrl || `/resumes/${app.resume}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50/60 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                        >
                          <FileText size={13} />
                          <span>
                            {app.resumeFileName || "View Submitted Resume"}
                          </span>
                          <ExternalLink size={12} />
                        </a>
                      </div>
                    )}

                    <p className="mt-3 text-xs text-gray-400">
                      Applied on {new Date(app.appliedAt).toLocaleDateString()}
                    </p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center shadow-sm">
                <p className="text-base font-semibold text-gray-800">
                  No applications yet
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  Browse open positions and submit your first application.
                </p>
              </div>
            )
          ) : jobs.length > 0 ? (
            <div className="space-y-4">
              {jobs.map((job) => (
                <JobCard
                  key={job._id}
                  job={job}
                  isCandidate={isCandidate}
                  onApply={setApplyingJob}
                />
              ))}

              {browsePage < browseTotalPages && (
                <div className="flex justify-center pt-2">
                  <button
                    type="button"
                    onClick={handleLoadMoreJobs}
                    disabled={loadingMoreBrowse}
                    className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-5 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {loadingMoreBrowse && (
                      <Loader2 size={15} className="animate-spin" />
                    )}
                    {loadingMoreBrowse ? "Loading more jobs..." : "Load More Jobs"}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center shadow-sm">
              <p className="text-base font-semibold text-gray-800">
                {isCompany && !hasActiveJobFilters
                  ? "No active job posts for your company yet"
                  : "No active jobs found"}
              </p>
              <p className="mt-1 text-sm text-gray-500">
                {isCompany && !hasActiveJobFilters
                  ? 'Click "Post a Job" or check Manage Jobs for draft or closed listings.'
                  : "Try adjusting your search or filter criteria."}
              </p>
            </div>
          )}
        </div>

      {showJobForm && (
        <JobFormModal
          job={editingJob}
          saving={savingJob}
          onClose={() => {
            setShowJobForm(false);
            setEditingJob(null);
          }}
          onSubmit={handleSaveJob}
        />
      )}

      {applyingJob && (
        <ApplyJobModal
          job={applyingJob}
          submitting={submittingApplication}
          onClose={() => setApplyingJob(null)}
          onSubmit={handleApplySubmit}
        />
      )}

      {selectedJobForApplicants && (
        <ApplicantsModal
          job={selectedJobForApplicants}
          onClose={() => setSelectedJobForApplicants(null)}
        />
      )}
    </>
  );
}

export default Jobs;
