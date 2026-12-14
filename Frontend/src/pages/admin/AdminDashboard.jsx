import { useCallback, useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  BadgeCheck,
  Ban,
  BriefcaseBusiness,
  Building2,
  CheckCircle2,
  ClipboardList,
  ExternalLink,
  FileText,
  Handshake,
  History,
  LayoutTemplate,
  Loader2,
  Newspaper,
  Pencil,
  Plus,
  RefreshCw,
  Search,
  ShieldCheck,
  ShieldOff,
  Trash2,
  Users,
  X,
} from "lucide-react";

import Navbar from "../../components/layout/Navbar";
import Sidebar from "../../components/layout/Sidebar";
import TemplateFormModal from "../../components/admin/TemplateFormModal";
import VerifiedBadge from "../../components/common/VerifiedBadge";
import api from "../../services/api";
import { useAuth } from "../../context/authContextObject";

const TABS = [
  { id: "overview", label: "Overview", icon: ShieldCheck },
  { id: "users", label: "Users", icon: Users },
  { id: "companies", label: "Companies", icon: Building2 },
  { id: "posts", label: "Posts", icon: Newspaper },
  { id: "jobs", label: "Jobs", icon: BriefcaseBusiness },
  { id: "applications", label: "Applications", icon: ClipboardList },
  { id: "connections", label: "Connections", icon: Handshake },
  { id: "resumes", label: "Resumes", icon: FileText },
  { id: "templates", label: "Resume Templates", icon: LayoutTemplate },
  { id: "audit", label: "Audit Logs", icon: History },
];

const STATUS_BADGES = {
  active: "bg-emerald-50 text-emerald-700",
  restricted: "bg-red-50 text-red-600",
  draft: "bg-amber-50 text-amber-700",
  closed: "bg-gray-100 text-gray-600",
  pending: "bg-amber-50 text-amber-700",
  reviewed: "bg-blue-50 text-blue-700",
  shortlisted: "bg-indigo-50 text-indigo-700",
  accepted: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-600",
};

function ModerationModal({ pendingAction, onClose, onConfirm, submitting }) {
  const [reason, setReason] = useState("");

  if (!pendingAction) return null;

  const handleSubmit = (event) => {
    event.preventDefault();
    onConfirm(reason.trim());
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="mb-4 flex items-center justify-between border-b border-gray-100 pb-3">
          <h3 className="text-base font-bold text-gray-900">
            {pendingAction.title}
          </h3>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-600"
          >
            <X size={18} />
          </button>
        </div>

        <p className="mb-3 text-sm text-gray-600">{pendingAction.description}</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-gray-500">
              Reason (recorded in Audit Log)
            </label>
            <textarea
              value={reason}
              onChange={(event) => setReason(event.target.value)}
              rows={3}
              maxLength={300}
              placeholder="Optional moderation note..."
              className="w-full resize-none rounded-xl border border-gray-200 px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
            />
          </div>

          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className={`rounded-xl px-4 py-2 text-xs font-semibold text-white disabled:opacity-50 ${
                pendingAction.danger
                  ? "bg-red-600 hover:bg-red-700"
                  : "bg-blue-600 hover:bg-blue-700"
              }`}
            >
              {submitting ? "Processing..." : pendingAction.confirmLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function AdminDashboard() {
  const { user: currentUser } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const requestedTab = searchParams.get("tab") || "overview";
  const activeTab = TABS.some((tab) => tab.id === requestedTab)
    ? requestedTab
    : "overview";

  const handleTabSelect = (tabId) => {
    setSearchParams(tabId === "overview" ? {} : { tab: tabId });
  };

  const [loading, setLoading] = useState(true);
  const [submittingAction, setSubmittingAction] = useState(false);

  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [companies, setCompanies] = useState([]);
  const [posts, setPosts] = useState([]);
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [connections, setConnections] = useState([]);
  const [resumes, setResumes] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [auditLogs, setAuditLogs] = useState([]);

  const [showTemplateModal, setShowTemplateModal] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState(null);
  const [savingTemplate, setSavingTemplate] = useState(false);

  // Filters
  const [userSearch, setUserSearch] = useState("");
  const [userRoleFilter, setUserRoleFilter] = useState("");
  const [userStatusFilter, setUserStatusFilter] = useState("");

  const [companySearch, setCompanySearch] = useState("");
  const [companyVerificationFilter, setCompanyVerificationFilter] =
    useState("");

  const [postSearch, setPostSearch] = useState("");
  const [postStatusFilter, setPostStatusFilter] = useState("");

  const [jobSearch, setJobSearch] = useState("");
  const [jobStatusFilter, setJobStatusFilter] = useState("");

  const [applicationStatusFilter, setApplicationStatusFilter] = useState("");
  const [connectionStatusFilter, setConnectionStatusFilter] = useState("");
  const [resumeSearch, setResumeSearch] = useState("");

  const [auditTargetFilter, setAuditTargetFilter] = useState("");
  const [pendingAction, setPendingAction] = useState(null);

  const fetchStats = useCallback(async () => {
    const response = await api.get("/admin/stats");
    setStats(response.data?.stats || null);
  }, []);

  const fetchTabData = useCallback(
    async (tab = activeTab) => {
      setLoading(true);
      try {
        if (tab === "overview") {
          await fetchStats();
        } else if (tab === "users") {
          const response = await api.get("/admin/users", {
            params: {
              ...(userSearch.trim() ? { search: userSearch.trim() } : {}),
              ...(userRoleFilter ? { role: userRoleFilter } : {}),
              ...(userStatusFilter ? { status: userStatusFilter } : {}),
            },
          });
          setUsers(response.data?.users || []);
        } else if (tab === "companies") {
          const response = await api.get("/admin/companies", {
            params: {
              ...(companySearch.trim() ? { search: companySearch.trim() } : {}),
              ...(companyVerificationFilter
                ? { verification: companyVerificationFilter }
                : {}),
            },
          });
          setCompanies(response.data?.companies || []);
        } else if (tab === "posts") {
          const response = await api.get("/admin/posts", {
            params: {
              ...(postSearch.trim() ? { search: postSearch.trim() } : {}),
              ...(postStatusFilter ? { status: postStatusFilter } : {}),
            },
          });
          setPosts(response.data?.posts || []);
        } else if (tab === "jobs") {
          const response = await api.get("/admin/jobs", {
            params: {
              ...(jobSearch.trim() ? { search: jobSearch.trim() } : {}),
              ...(jobStatusFilter ? { status: jobStatusFilter } : {}),
            },
          });
          setJobs(response.data?.jobs || []);
        } else if (tab === "applications") {
          const response = await api.get("/admin/applications", {
            params: {
              ...(applicationStatusFilter
                ? { status: applicationStatusFilter }
                : {}),
            },
          });
          setApplications(response.data?.applications || []);
        } else if (tab === "connections") {
          const response = await api.get("/admin/connections", {
            params: {
              ...(connectionStatusFilter
                ? { status: connectionStatusFilter }
                : {}),
            },
          });
          setConnections(response.data?.connections || []);
        } else if (tab === "resumes") {
          const response = await api.get("/admin/resumes", {
            params: {
              ...(resumeSearch.trim() ? { search: resumeSearch.trim() } : {}),
            },
          });
          setResumes(response.data?.resumes || []);
        } else if (tab === "templates") {
          const response = await api.get("/admin/resume-templates");
          setTemplates(response.data?.templates || []);
        } else if (tab === "audit") {
          const response = await api.get("/admin/audit-logs", {
            params: {
              ...(auditTargetFilter ? { targetType: auditTargetFilter } : {}),
            },
          });
          setAuditLogs(response.data?.logs || []);
        }
      } catch (error) {
        toast.error(
          error.response?.data?.message || "Failed to load admin data."
        );
      } finally {
        setLoading(false);
      }
    },
    [
      activeTab,
      applicationStatusFilter,
      auditTargetFilter,
      companySearch,
      companyVerificationFilter,
      connectionStatusFilter,
      fetchStats,
      jobSearch,
      jobStatusFilter,
      postSearch,
      postStatusFilter,
      resumeSearch,
      userRoleFilter,
      userSearch,
      userStatusFilter,
    ]
  );

  useEffect(() => {
    let ignore = false;
    Promise.resolve().then(() => {
      if (!ignore) {
        fetchTabData(activeTab);
      }
    });
    return () => {
      ignore = true;
    };
  }, [activeTab, fetchTabData]);

  const handleConfirmModeration = async (reason) => {
    if (!pendingAction) return;

    try {
      setSubmittingAction(true);
      await pendingAction.run(reason);
      setPendingAction(null);
      await Promise.all([fetchStats(), fetchTabData(activeTab)]);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Moderation action failed."
      );
    } finally {
      setSubmittingAction(false);
    }
  };

  const handleSaveTemplate = async (payload) => {
    try {
      setSavingTemplate(true);
      if (editingTemplate?._id) {
        await api.patch(
          `/admin/resume-templates/${editingTemplate._id}`,
          payload
        );
        toast.success("Resume template updated");
      } else {
        await api.post("/admin/resume-templates", payload);
        toast.success("Resume template created");
      }
      setShowTemplateModal(false);
      setEditingTemplate(null);
      await Promise.all([fetchStats(), fetchTabData("templates")]);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to save resume template."
      );
    } finally {
      setSavingTemplate(false);
    }
  };

  const handleToggleTemplateActive = async (template) => {
    try {
      await api.patch(`/admin/resume-templates/${template._id}`, {
        isActive: !template.isActive,
      });
      toast.success(
        !template.isActive
          ? "Template enabled for candidates"
          : "Template disabled for candidates"
      );
      await Promise.all([fetchStats(), fetchTabData("templates")]);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to update template status."
      );
    }
  };

  const handleDeleteTemplate = async (template) => {
    if (
      !window.confirm(
        `Delete template "${template.name}"? Candidates will no longer be able to choose it.`
      )
    ) {
      return;
    }

    try {
      await api.delete(`/admin/resume-templates/${template._id}`);
      toast.success("Resume template deleted");
      await Promise.all([fetchStats(), fetchTabData("templates")]);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to delete resume template."
      );
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f5f8]">
      <Navbar />

      <main className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-6 px-4 py-6 md:grid-cols-12">
        <div className="w-full md:col-span-4 lg:col-span-3 lg:sticky lg:top-24 lg:self-start">
          <Sidebar />
        </div>

        <section className="space-y-4 md:col-span-8 lg:col-span-9">
          {/* Header Card */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                  <ShieldCheck size={22} />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-gray-900">
                    Admin Dashboard
                  </h1>
                  <p className="text-sm text-gray-500">
                    Monitor platform health, moderate users/posts/jobs, and
                    review audit trails.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => fetchTabData(activeTab)}
                className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                <RefreshCw size={14} />
                Refresh
              </button>
            </div>

            {/* Navigation Tabs */}
            <div className="mt-4 flex flex-wrap gap-2 border-t border-gray-100 pt-4">
              {TABS.map((tab) => {
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => handleTabSelect(tab.id)}
                    className={`inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                      activeTab === tab.id
                        ? "bg-indigo-600 text-white"
                        : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                    }`}
                  >
                    <Icon size={14} />
                    {tab.label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Overview Tab */}
          {activeTab === "overview" && (
            <div className="space-y-4">
              {loading && !stats ? (
                <div className="flex items-center justify-center rounded-2xl border border-gray-200 bg-white py-14 text-gray-500">
                  <Loader2 size={22} className="animate-spin text-indigo-600" />
                </div>
              ) : (
                <>
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                          Total Users
                        </span>
                        <Users size={18} className="text-blue-600" />
                      </div>
                      <p className="mt-2 text-2xl font-bold text-gray-900">
                        {stats?.users?.total ?? 0}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {stats?.users?.candidates ?? 0} candidates ·{" "}
                        {stats?.users?.companies ?? 0} companies (
                        <span className="font-semibold text-blue-600">
                          {stats?.users?.verifiedCompanies ?? 0} verified
                        </span>
                        ) ·{" "}
                        <span className="font-semibold text-red-600">
                          {stats?.users?.restricted ?? 0} restricted
                        </span>
                      </p>
                    </div>

                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                          Feed Posts
                        </span>
                        <Newspaper size={18} className="text-indigo-600" />
                      </div>
                      <p className="mt-2 text-2xl font-bold text-gray-900">
                        {stats?.posts?.total ?? 0}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {stats?.posts?.active ?? 0} active ·{" "}
                        <span className="font-semibold text-red-600">
                          {stats?.posts?.restricted ?? 0} restricted
                        </span>
                      </p>
                    </div>

                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                          Job Openings
                        </span>
                        <BriefcaseBusiness
                          size={18}
                          className="text-emerald-600"
                        />
                      </div>
                      <p className="mt-2 text-2xl font-bold text-gray-900">
                        {stats?.jobs?.total ?? 0}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {stats?.jobs?.active ?? 0} active ·{" "}
                        <span className="font-semibold text-red-600">
                          {stats?.jobs?.restricted ?? 0} restricted
                        </span>
                      </p>
                    </div>

                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                          Job Applications
                        </span>
                        <ClipboardList size={18} className="text-amber-600" />
                      </div>
                      <p className="mt-2 text-2xl font-bold text-gray-900">
                        {stats?.applications ?? 0}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        Submitted by candidates
                      </p>
                    </div>

                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                          Saved Resumes
                        </span>
                        <FileText size={18} className="text-purple-600" />
                      </div>
                      <p className="mt-2 text-2xl font-bold text-gray-900">
                        {stats?.resumes ?? 0}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        {stats?.templates?.active ?? 0} of{" "}
                        {stats?.templates?.total ?? 0} templates active
                      </p>
                    </div>

                    <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                          Audit Events
                        </span>
                        <History size={18} className="text-slate-600" />
                      </div>
                      <p className="mt-2 text-2xl font-bold text-gray-900">
                        {stats?.auditLogs ?? 0}
                      </p>
                      <p className="mt-1 text-xs text-gray-500">
                        Logged admin moderation actions
                      </p>
                    </div>
                  </div>
                </>
              )}
            </div>
          )}

          {/* Users Tab */}
          {activeTab === "users" && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row">
                <div className="flex flex-1 items-center gap-2 rounded-xl bg-gray-100 px-3 py-2">
                  <Search size={16} className="text-gray-500" />
                  <input
                    type="text"
                    value={userSearch}
                    onChange={(event) => setUserSearch(event.target.value)}
                    placeholder="Search user name or email..."
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>
                <select
                  value={userRoleFilter}
                  onChange={(event) => setUserRoleFilter(event.target.value)}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 outline-none"
                >
                  <option value="">All Roles</option>
                  <option value="candidate">Candidate</option>
                  <option value="company">Company</option>
                  <option value="admin">Admin</option>
                </select>
                <select
                  value={userStatusFilter}
                  onChange={(event) => setUserStatusFilter(event.target.value)}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 outline-none"
                >
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="restricted">Restricted</option>
                </select>
              </div>

              <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                {loading ? (
                  <div className="flex items-center justify-center py-14">
                    <Loader2
                      size={22}
                      className="animate-spin text-indigo-600"
                    />
                  </div>
                ) : users.length === 0 ? (
                  <p className="py-12 text-center text-sm text-gray-500">
                    No matching users found.
                  </p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {users.map((item) => {
                      const isSelf =
                        item._id === currentUser?.id ||
                        item._id === currentUser?._id;
                      const nextStatus =
                        item.status === "restricted" ? "active" : "restricted";

                      return (
                        <div
                          key={item._id}
                          className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                        >
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <span className="text-sm font-bold text-gray-900">
                                {item.name}
                              </span>
                              {item.role === "company" && (
                                <VerifiedBadge
                                  verified={Boolean(item.isVerified)}
                                />
                              )}
                              <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-gray-600">
                                {item.role}
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                                  STATUS_BADGES[item.status] ||
                                  "bg-gray-100 text-gray-600"
                                }`}
                              >
                                {item.status}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-gray-500">
                              {item.email} · Joined{" "}
                              {new Date(item.createdAt).toLocaleDateString()}
                            </p>
                          </div>

                          {!isSelf && (
                            <button
                              type="button"
                              onClick={() =>
                                setPendingAction({
                                  title:
                                    nextStatus === "restricted"
                                      ? `Restrict ${item.name}`
                                      : `Restore ${item.name}`,
                                  description:
                                    nextStatus === "restricted"
                                      ? "Restricting this account will block login and revoke active refresh sessions."
                                      : "This account will regain access to Brighter.",
                                  confirmLabel:
                                    nextStatus === "restricted"
                                      ? "Restrict User"
                                      : "Activate User",
                                  danger: nextStatus === "restricted",
                                  run: async (reason) => {
                                    await api.patch(
                                      `/admin/users/${item._id}/status`,
                                      { status: nextStatus, reason }
                                    );
                                    toast.success(
                                      nextStatus === "restricted"
                                        ? "User restricted"
                                        : "User activated"
                                    );
                                  },
                                })
                              }
                              className={`inline-flex w-fit items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                                item.status === "restricted"
                                  ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                  : "bg-red-50 text-red-600 hover:bg-red-100"
                              }`}
                            >
                              {item.status === "restricted" ? (
                                <>
                                  <CheckCircle2 size={14} />
                                  Activate
                                </>
                              ) : (
                                <>
                                  <Ban size={14} />
                                  Restrict
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Companies Verification Tab */}
          {activeTab === "companies" && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row">
                <div className="flex flex-1 items-center gap-2 rounded-xl bg-gray-100 px-3 py-2">
                  <Search size={16} className="text-gray-500" />
                  <input
                    type="text"
                    value={companySearch}
                    onChange={(event) => setCompanySearch(event.target.value)}
                    placeholder="Search company name, email, or industry..."
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>
                <select
                  value={companyVerificationFilter}
                  onChange={(event) =>
                    setCompanyVerificationFilter(event.target.value)
                  }
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 outline-none"
                >
                  <option value="">All Companies</option>
                  <option value="verified">Verified Only</option>
                  <option value="unverified">Pending Verification</option>
                </select>
              </div>

              <div className="space-y-3">
                {loading ? (
                  <div className="flex items-center justify-center rounded-2xl border border-gray-200 bg-white py-14">
                    <Loader2
                      size={22}
                      className="animate-spin text-indigo-600"
                    />
                  </div>
                ) : companies.length === 0 ? (
                  <div className="rounded-2xl border border-gray-200 bg-white py-12 text-center text-sm text-gray-500">
                    No matching company accounts found.
                  </div>
                ) : (
                  companies.map((comp) => {
                    const companyName =
                      comp.profile?.companyName || comp.name || "Company";
                    const nextVerified = !comp.isVerified;

                    return (
                      <div
                        key={comp._id}
                        className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                      >
                        <div className="flex items-start gap-3.5">
                          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-blue-50 text-blue-600">
                            {comp.profile?.logo ? (
                              <img
                                src={comp.profile.logo}
                                alt={companyName}
                                className="h-full w-full object-cover"
                              />
                            ) : (
                              <Building2 size={20} />
                            )}
                          </div>

                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-sm font-bold text-gray-900">
                                {companyName}
                              </h3>
                              <VerifiedBadge
                                verified={comp.isVerified}
                                variant="pill"
                                showPending
                              />
                              <span
                                className={`rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize ${
                                  STATUS_BADGES[comp.status] ||
                                  "bg-gray-100 text-gray-600"
                                }`}
                              >
                                {comp.status}
                              </span>
                            </div>

                            <p className="mt-1 text-xs text-gray-500">
                              {comp.email}
                              {comp.profile?.industry
                                ? ` · ${comp.profile.industry}`
                                : ""}
                              {comp.profile?.location
                                ? ` · ${comp.profile.location}`
                                : ""}
                            </p>

                            <p className="mt-1 text-xs font-medium text-gray-600">
                              {comp.totalJobs} job{comp.totalJobs === 1 ? "" : "s"}{" "}
                              posted ({comp.activeJobs} active)
                              {!comp.isVerified && comp.activeJobs > 0 && (
                                <span className="ml-1 text-amber-700">
                                  — hidden from candidates until verified
                                </span>
                              )}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            setPendingAction({
                              title: nextVerified
                                ? `Verify ${companyName}`
                                : `Remove Verification for ${companyName}`,
                              description: nextVerified
                                ? "Verified companies receive the Verified Badge and candidates can view and apply to their active job postings."
                                : "Removing verification hides this company's job postings from candidates immediately.",
                              confirmLabel: nextVerified
                                ? "Verify Company"
                                : "Remove Verification",
                              danger: !nextVerified,
                              run: async (reason) => {
                                await api.patch(
                                  `/admin/companies/${comp._id}/verify`,
                                  { isVerified: nextVerified, reason }
                                );
                                toast.success(
                                  nextVerified
                                    ? `${companyName} verified!`
                                    : `Verification removed for ${companyName}`
                                );
                              },
                            })
                          }
                          className={`inline-flex w-fit shrink-0 items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-semibold transition ${
                            comp.isVerified
                              ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                              : "bg-blue-600 text-white hover:bg-blue-700"
                          }`}
                        >
                          {comp.isVerified ? (
                            <>
                              <ShieldOff size={14} />
                              Unverify
                            </>
                          ) : (
                            <>
                              <BadgeCheck size={15} />
                              Verify Company
                            </>
                          )}
                        </button>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Posts Tab */}
          {activeTab === "posts" && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row">
                <div className="flex flex-1 items-center gap-2 rounded-xl bg-gray-100 px-3 py-2">
                  <Search size={16} className="text-gray-500" />
                  <input
                    type="text"
                    value={postSearch}
                    onChange={(event) => setPostSearch(event.target.value)}
                    placeholder="Search post content..."
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>
                <select
                  value={postStatusFilter}
                  onChange={(event) => setPostStatusFilter(event.target.value)}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 outline-none"
                >
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="restricted">Restricted</option>
                </select>
              </div>

              <div className="space-y-3">
                {loading ? (
                  <div className="flex items-center justify-center rounded-2xl border border-gray-200 bg-white py-14">
                    <Loader2
                      size={22}
                      className="animate-spin text-indigo-600"
                    />
                  </div>
                ) : posts.length === 0 ? (
                  <div className="rounded-2xl border border-gray-200 bg-white py-12 text-center text-sm text-gray-500">
                    No matching posts found.
                  </div>
                ) : (
                  posts.map((post) => {
                    const nextStatus =
                      post.status === "restricted" ? "active" : "restricted";

                    return (
                      <div
                        key={post._id}
                        className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
                      >
                        <div className="flex flex-wrap items-start justify-between gap-3">
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-gray-900">
                                {post.author?.name || "Unknown Author"}
                              </span>
                              <span className="text-xs text-gray-400">
                                ({post.author?.role || "member"})
                              </span>
                              <span
                                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                                  STATUS_BADGES[post.status] ||
                                  "bg-gray-100 text-gray-600"
                                }`}
                              >
                                {post.status}
                              </span>
                            </div>
                            <p className="mt-0.5 text-xs text-gray-400">
                              {new Date(post.createdAt).toLocaleString()}
                            </p>
                          </div>

                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() =>
                                setPendingAction({
                                  title:
                                    nextStatus === "restricted"
                                      ? "Restrict Post"
                                      : "Restore Post",
                                  description:
                                    nextStatus === "restricted"
                                      ? "Restricted posts are hidden from the public feed."
                                      : "Restored posts become visible on the feed again.",
                                  confirmLabel:
                                    nextStatus === "restricted"
                                      ? "Restrict Post"
                                      : "Restore Post",
                                  danger: nextStatus === "restricted",
                                  run: async (reason) => {
                                    await api.patch(
                                      `/admin/posts/${post._id}/status`,
                                      { status: nextStatus, reason }
                                    );
                                    toast.success(
                                      nextStatus === "restricted"
                                        ? "Post restricted"
                                        : "Post restored"
                                    );
                                  },
                                })
                              }
                              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold ${
                                post.status === "restricted"
                                  ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                  : "bg-amber-50 text-amber-700 hover:bg-amber-100"
                              }`}
                            >
                              {post.status === "restricted"
                                ? "Restore"
                                : "Restrict"}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                setPendingAction({
                                  title: "Delete Post Permanently",
                                  description:
                                    "This removes the post and its likes, comments, and bookmarks permanently.",
                                  confirmLabel: "Delete Post",
                                  danger: true,
                                  run: async (reason) => {
                                    await api.delete(
                                      `/admin/posts/${post._id}`,
                                      { data: { reason } }
                                    );
                                    toast.success("Post deleted");
                                  },
                                })
                              }
                              className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100"
                            >
                              <Trash2 size={13} />
                              Delete
                            </button>
                          </div>
                        </div>

                        <p className="mt-3 whitespace-pre-line text-sm text-gray-700">
                          {post.content}
                        </p>

                        {post.image && (
                          <img
                            src={post.image}
                            alt="Post attachment"
                            className="mt-3 max-h-48 rounded-xl object-cover"
                          />
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Jobs Tab */}
          {activeTab === "jobs" && (
            <div className="space-y-4">
              <div className="flex flex-col gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:flex-row">
                <div className="flex flex-1 items-center gap-2 rounded-xl bg-gray-100 px-3 py-2">
                  <Search size={16} className="text-gray-500" />
                  <input
                    type="text"
                    value={jobSearch}
                    onChange={(event) => setJobSearch(event.target.value)}
                    placeholder="Search job title or location..."
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>
                <select
                  value={jobStatusFilter}
                  onChange={(event) => setJobStatusFilter(event.target.value)}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 outline-none"
                >
                  <option value="">All Status</option>
                  <option value="active">Active</option>
                  <option value="draft">Draft</option>
                  <option value="closed">Closed</option>
                  <option value="restricted">Restricted</option>
                </select>
              </div>

              <div className="space-y-3">
                {loading ? (
                  <div className="flex items-center justify-center rounded-2xl border border-gray-200 bg-white py-14">
                    <Loader2
                      size={22}
                      className="animate-spin text-indigo-600"
                    />
                  </div>
                ) : jobs.length === 0 ? (
                  <div className="rounded-2xl border border-gray-200 bg-white py-12 text-center text-sm text-gray-500">
                    No matching jobs found.
                  </div>
                ) : (
                  jobs.map((job) => {
                    const nextStatus =
                      job.status === "restricted" ? "active" : "restricted";

                    return (
                      <div
                        key={job._id}
                        className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <h3 className="text-sm font-bold text-gray-900">
                              {job.title}
                            </h3>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                                STATUS_BADGES[job.status] ||
                                "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {job.status}
                            </span>
                          </div>
                          <div className="mt-1 flex flex-wrap items-center gap-1.5 text-xs text-gray-500">
                            <span>
                              {job.companyProfile?.companyName ||
                                job.company?.name ||
                                "Company"}
                            </span>
                            <VerifiedBadge
                              verified={Boolean(job.company?.isVerified)}
                              variant="pill"
                              showPending
                            />
                            <span>· {job.location} ·</span>
                            <span className="capitalize">
                              {job.employmentType}
                            </span>
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            onClick={() =>
                              setPendingAction({
                                title:
                                  nextStatus === "restricted"
                                    ? `Restrict "${job.title}"`
                                    : `Activate "${job.title}"`,
                                description:
                                  nextStatus === "restricted"
                                    ? "Restricted jobs are hidden from candidates."
                                    : "This job will become active and visible again.",
                                confirmLabel:
                                  nextStatus === "restricted"
                                    ? "Restrict Job"
                                    : "Activate Job",
                                danger: nextStatus === "restricted",
                                run: async (reason) => {
                                  await api.patch(
                                    `/admin/jobs/${job._id}/status`,
                                    { status: nextStatus, reason }
                                  );
                                  toast.success(
                                    nextStatus === "restricted"
                                      ? "Job restricted"
                                      : "Job activated"
                                  );
                                },
                              })
                            }
                            className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
                              job.status === "restricted"
                                ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                                : "bg-amber-50 text-amber-700 hover:bg-amber-100"
                            }`}
                          >
                            {job.status === "restricted"
                              ? "Activate"
                              : "Restrict"}
                          </button>

                          <button
                            type="button"
                            onClick={() =>
                              setPendingAction({
                                title: `Delete "${job.title}"`,
                                description:
                                  "This deletes the job posting and all associated applications permanently.",
                                confirmLabel: "Delete Job",
                                danger: true,
                                run: async (reason) => {
                                  await api.delete(`/admin/jobs/${job._id}`, {
                                    data: { reason },
                                  });
                                  toast.success("Job deleted");
                                },
                              })
                            }
                            className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100"
                          >
                            <Trash2 size={13} />
                            Delete
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          )}

          {/* Applications Tab */}
          {activeTab === "applications" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold text-gray-600">
                  Filter job applications by hiring status
                </p>
                <select
                  value={applicationStatusFilter}
                  onChange={(event) =>
                    setApplicationStatusFilter(event.target.value)
                  }
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 outline-none"
                >
                  <option value="">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="reviewed">Reviewed</option>
                  <option value="shortlisted">Shortlisted</option>
                  <option value="accepted">Accepted</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                {loading ? (
                  <div className="flex items-center justify-center py-14">
                    <Loader2
                      size={22}
                      className="animate-spin text-indigo-600"
                    />
                  </div>
                ) : applications.length === 0 ? (
                  <p className="py-12 text-center text-sm text-gray-500">
                    No job applications found.
                  </p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {applications.map((app) => (
                      <div
                        key={app._id}
                        className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-gray-900">
                              {app.candidate?.name || "Candidate"}
                            </span>
                            <span className="text-xs text-gray-400">
                              applied for
                            </span>
                            <span className="text-sm font-semibold text-indigo-700">
                              {app.job?.title || "Job"}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                                STATUS_BADGES[app.status] ||
                                "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {app.status}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-gray-500">
                            {app.candidate?.email} · Company:{" "}
                            {app.job?.company?.name || "Company"} ·{" "}
                            {new Date(
                              app.appliedAt || app.createdAt
                            ).toLocaleDateString()}
                          </p>
                        </div>

                        {(app.resumeUrl || app.resume?._id) && (
                          <a
                            href={app.resumeUrl || `/resumes/${app.resume._id}`}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                          >
                            <FileText size={13} />
                            <span>
                              {app.resumeFileName ||
                                app.resume?.title ||
                                "View Resume"}
                            </span>
                            <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Connections Tab */}
          {activeTab === "connections" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold text-gray-600">
                  Filter member connections by status
                </p>
                <select
                  value={connectionStatusFilter}
                  onChange={(event) =>
                    setConnectionStatusFilter(event.target.value)
                  }
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 outline-none"
                >
                  <option value="">All Status</option>
                  <option value="accepted">Accepted</option>
                  <option value="pending">Pending</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                {loading ? (
                  <div className="flex items-center justify-center py-14">
                    <Loader2
                      size={22}
                      className="animate-spin text-indigo-600"
                    />
                  </div>
                ) : connections.length === 0 ? (
                  <p className="py-12 text-center text-sm text-gray-500">
                    No connections found.
                  </p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {connections.map((conn) => (
                      <div
                        key={conn._id}
                        className="flex flex-col justify-between gap-2 px-5 py-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-sm">
                            <span className="font-bold text-gray-900">
                              {conn.requester?.name || "Member"}
                            </span>
                            <span className="text-xs text-gray-400">↔</span>
                            <span className="font-bold text-gray-900">
                              {conn.recipient?.name || "Member"}
                            </span>
                            <span
                              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                                STATUS_BADGES[conn.status] ||
                                "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {conn.status}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-gray-500">
                            {conn.requester?.email} · {conn.recipient?.email} ·{" "}
                            {new Date(conn.updatedAt).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Resumes Tab */}
          {activeTab === "resumes" && (
            <div className="space-y-4">
              <div className="flex items-center gap-2 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className="flex flex-1 items-center gap-2 rounded-xl bg-gray-100 px-3 py-2">
                  <Search size={16} className="text-gray-500" />
                  <input
                    type="text"
                    value={resumeSearch}
                    onChange={(event) => setResumeSearch(event.target.value)}
                    placeholder="Search resume title..."
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => handleTabSelect("templates")}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                >
                  <LayoutTemplate size={14} />
                  Manage Templates
                </button>
              </div>

              <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                {loading ? (
                  <div className="flex items-center justify-center py-14">
                    <Loader2
                      size={22}
                      className="animate-spin text-indigo-600"
                    />
                  </div>
                ) : resumes.length === 0 ? (
                  <p className="py-12 text-center text-sm text-gray-500">
                    No resumes created yet.
                  </p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {resumes.map((resItem) => (
                      <div
                        key={resItem._id}
                        className="flex flex-col justify-between gap-3 px-5 py-4 sm:flex-row sm:items-center"
                      >
                        <div>
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-gray-900">
                              {resItem.title}
                            </span>
                            <span className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-blue-700">
                              {resItem.template}
                            </span>
                          </div>
                          <p className="mt-0.5 text-xs text-gray-500">
                            {resItem.candidate?.name || "Candidate"} (
                            {resItem.candidate?.email}) · Updated{" "}
                            {new Date(resItem.updatedAt).toLocaleDateString()}
                          </p>
                        </div>

                        <a
                          href={`/resumes/${resItem._id}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex w-fit items-center gap-1.5 rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                        >
                          <ExternalLink size={13} />
                          Preview Resume
                        </a>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {/* Resume Templates Tab */}
          {activeTab === "templates" && (
            <div className="space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                <div>
                  <h2 className="text-sm font-bold text-gray-900">
                    Manage Resume Templates
                  </h2>
                  <p className="text-xs text-gray-500">
                    Only active templates listed here can be selected and used
                    by candidates.
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    setEditingTemplate(null);
                    setShowTemplateModal(true);
                  }}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                >
                  <Plus size={15} />
                  Add Template
                </button>
              </div>

              <div className="space-y-3">
                {loading ? (
                  <div className="flex items-center justify-center rounded-2xl border border-gray-200 bg-white py-14">
                    <Loader2
                      size={22}
                      className="animate-spin text-indigo-600"
                    />
                  </div>
                ) : templates.length === 0 ? (
                  <div className="rounded-2xl border border-gray-200 bg-white py-12 text-center text-sm text-gray-500">
                    No resume templates configured yet. Click &ldquo;Add
                    Template&rdquo; to publish one for candidates.
                  </div>
                ) : (
                  templates.map((tpl) => (
                    <div
                      key={tpl._id}
                      className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center"
                    >
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <span
                            className="h-3.5 w-3.5 shrink-0 rounded-full border border-gray-200"
                            style={{
                              backgroundColor:
                                tpl.defaultAccentColor || "#3B82F6",
                            }}
                          />
                          <h3 className="text-sm font-bold text-gray-900">
                            {tpl.name}
                          </h3>
                          <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-gray-600">
                            {tpl.layoutType}
                          </span>
                          <span
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              tpl.isActive
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-gray-100 text-gray-500"
                            }`}
                          >
                            {tpl.isActive ? "Active" : "Disabled"}
                          </span>
                        </div>
                        {tpl.description && (
                          <p className="mt-1.5 text-xs text-gray-600">
                            {tpl.description}
                          </p>
                        )}
                        <p className="mt-1 font-mono text-[11px] text-gray-400">
                          slug: {tpl.slug}
                        </p>
                      </div>

                      <div className="flex shrink-0 flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleTemplateActive(tpl)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                            tpl.isActive
                              ? "bg-amber-50 text-amber-700 hover:bg-amber-100"
                              : "bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                          }`}
                        >
                          {tpl.isActive ? "Disable" : "Enable"}
                        </button>

                        <button
                          type="button"
                          onClick={() => {
                            setEditingTemplate(tpl);
                            setShowTemplateModal(true);
                          }}
                          className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                        >
                          <Pencil size={13} />
                          Edit
                        </button>

                        <button
                          type="button"
                          onClick={() => handleDeleteTemplate(tpl)}
                          className="inline-flex items-center gap-1 rounded-xl bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-100"
                        >
                          <Trash2 size={13} />
                          Delete
                        </button>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}

          {/* Audit Logs Tab */}
          {activeTab === "audit" && (
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-2xl border border-gray-200 bg-white p-4 shadow-sm">
                <p className="text-xs font-semibold text-gray-600">
                  Filter moderation audit trail by target type
                </p>
                <select
                  value={auditTargetFilter}
                  onChange={(event) => setAuditTargetFilter(event.target.value)}
                  className="rounded-xl border border-gray-200 bg-white px-3 py-2 text-xs font-semibold text-gray-700 outline-none"
                >
                  <option value="">All Targets</option>
                  <option value="user">User</option>
                  <option value="post">Post</option>
                  <option value="job">Job</option>
                  <option value="resume">Resume</option>
                </select>
              </div>

              <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                {loading ? (
                  <div className="flex items-center justify-center py-14">
                    <Loader2
                      size={22}
                      className="animate-spin text-indigo-600"
                    />
                  </div>
                ) : auditLogs.length === 0 ? (
                  <p className="py-12 text-center text-sm text-gray-500">
                    No audit log entries recorded yet.
                  </p>
                ) : (
                  <div className="divide-y divide-gray-100">
                    {auditLogs.map((log) => (
                      <div key={log._id} className="px-5 py-4">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-bold text-indigo-700">
                              {log.action}
                            </span>
                            <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-gray-600">
                              {log.targetType}
                            </span>
                            <span className="text-xs text-gray-500">
                              by{" "}
                              <strong className="text-gray-700">
                                {log.actor?.name || "Admin"}
                              </strong>
                            </span>
                          </div>
                          <span className="text-xs text-gray-400">
                            {new Date(log.createdAt).toLocaleString()}
                          </span>
                        </div>

                        {log.reason && (
                          <p className="mt-2 rounded-lg bg-gray-50 px-3 py-2 text-xs text-gray-700">
                            Reason: {log.reason}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}
        </section>
      </main>

      <ModerationModal
        key={pendingAction?.title || "closed"}
        pendingAction={pendingAction}
        onClose={() => setPendingAction(null)}
        onConfirm={handleConfirmModeration}
        submitting={submittingAction}
      />

      {showTemplateModal && (
        <TemplateFormModal
          key={editingTemplate?._id || "new-template"}
          template={editingTemplate}
          saving={savingTemplate}
          onClose={() => {
            setShowTemplateModal(false);
            setEditingTemplate(null);
          }}
          onSubmit={handleSaveTemplate}
        />
      )}
    </div>
  );
}

export default AdminDashboard;
