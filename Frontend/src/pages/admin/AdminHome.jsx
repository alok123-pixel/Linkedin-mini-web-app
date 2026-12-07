import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import {
  Activity,
  ArrowRight,
  BriefcaseBusiness,
  ClipboardList,
  FileText,
  Handshake,
  Loader2,
  Newspaper,
  RefreshCw,
  ShieldCheck,
  Users,
} from "lucide-react";

import Navbar from "../../components/layout/Navbar";
import api from "../../services/api";

const STATUS_BADGES = {
  active: "bg-emerald-50 text-emerald-700",
  restricted: "bg-red-50 text-red-600",
  pending: "bg-amber-50 text-amber-700",
  reviewed: "bg-blue-50 text-blue-700",
  shortlisted: "bg-indigo-50 text-indigo-700",
  accepted: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-600",
};

function AdminHome() {
  const [analytics, setAnalytics] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const loadAnalytics = useCallback(async (isManualRefresh = false) => {
    if (isManualRefresh) {
      setRefreshing(true);
    }
    try {
      const response = await api.get("/admin/analytics");
      setAnalytics(response.data);
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Failed to load live analytics."
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    let ignore = false;
    Promise.resolve().then(() => {
      if (!ignore) {
        loadAnalytics(false);
      }
    });
    return () => {
      ignore = true;
    };
  }, [loadAnalytics]);

  const summary = analytics?.summary || {};
  const dailyActivity = analytics?.dailyActivity || [];
  const usersByRole = (analytics?.usersByRole || []).filter(
    (item) => item.value > 0
  );
  const applicationsByStatus = analytics?.applicationsByStatus || [];
  const jobsByType = analytics?.jobsByType || [];
  const templateUsage = analytics?.templateUsage || [];

  const kpiCards = [
    {
      label: "Total Users",
      value: summary.totalUsers ?? 0,
      sub: `${summary.candidatesCount ?? 0} candidates · ${summary.companiesCount ?? 0} companies`,
      icon: Users,
      iconClass: "bg-blue-50 text-blue-600",
      to: "/admin?tab=users",
    },
    {
      label: "Active Posts",
      value: summary.activePosts ?? 0,
      sub: `${summary.totalPosts ?? 0} total posts published`,
      icon: Newspaper,
      iconClass: "bg-indigo-50 text-indigo-600",
      to: "/admin?tab=posts",
    },
    {
      label: "Active Jobs",
      value: summary.activeJobs ?? 0,
      sub: `${summary.totalJobs ?? 0} total job listings`,
      icon: BriefcaseBusiness,
      iconClass: "bg-emerald-50 text-emerald-600",
      to: "/admin?tab=jobs",
    },
    {
      label: "Job Applications",
      value: summary.totalApplications ?? 0,
      sub: "Live candidate submissions",
      icon: ClipboardList,
      iconClass: "bg-amber-50 text-amber-600",
      to: "/admin?tab=applications",
    },
    {
      label: "Connections",
      value: summary.acceptedConnections ?? 0,
      sub: "Accepted member links",
      icon: Handshake,
      iconClass: "bg-cyan-50 text-cyan-600",
      to: "/admin?tab=connections",
    },
    {
      label: "Resumes Created",
      value: summary.totalResumes ?? 0,
      sub: `${summary.activeTemplates ?? 0} active admin templates`,
      icon: FileText,
      iconClass: "bg-purple-50 text-purple-600",
      to: "/admin?tab=resumes",
    },
  ];

  return (
    <div className="min-h-screen bg-[#f3f5f8]">
      <Navbar />

      <main className="mx-auto max-w-7xl space-y-5 px-4 py-6 sm:px-6">
          {/* Header Banner */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Activity size={22} />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-gray-900">
                    Website Live Analytics
                  </h1>
                  <p className="text-xs text-gray-500">
                    Real-time charts from MongoDB records
                    {analytics?.generatedAt
                      ? ` · Updated ${new Date(
                          analytics.generatedAt
                        ).toLocaleTimeString()}`
                      : ""}
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  disabled={refreshing}
                  onClick={() => loadAnalytics(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                >
                  <RefreshCw
                    size={14}
                    className={refreshing ? "animate-spin" : ""}
                  />
                  {refreshing ? "Refreshing..." : "Refresh Live Data"}
                </button>

                <Link
                  to="/admin"
                  className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-700"
                >
                  <ShieldCheck size={14} />
                  Manage &amp; Moderate
                </Link>
              </div>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white py-20 text-sm text-gray-500 shadow-sm">
              <Loader2 size={22} className="animate-spin text-blue-600" />
              Loading live platform charts...
            </div>
          ) : (
            <>
              {/* Live KPI Summary Grid */}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {kpiCards.map((card) => {
                  const Icon = card.icon;
                  return (
                    <Link
                      key={card.label}
                      to={card.to}
                      className="group block rounded-2xl border border-gray-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md"
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold uppercase tracking-wider text-gray-400">
                          {card.label}
                        </span>
                        <div
                          className={`flex h-9 w-9 items-center justify-center rounded-xl ${card.iconClass}`}
                        >
                          <Icon size={18} />
                        </div>
                      </div>
                      <p className="mt-2 text-2xl font-bold text-gray-900">
                        {card.value}
                      </p>
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <p className="text-xs text-gray-500">{card.sub}</p>
                        <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-blue-600 opacity-80 transition group-hover:translate-x-0.5 group-hover:opacity-100">
                          View
                          <ArrowRight size={13} />
                        </span>
                      </div>
                    </Link>
                  );
                })}
              </div>

              {/* Row 1: 7-Day Activity Area Chart + User Role Donut */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:col-span-8">
                  <div className="mb-4">
                    <h2 className="text-sm font-bold text-gray-900">
                      7-Day Platform Activity
                    </h2>
                    <p className="text-xs text-gray-500">
                      Daily new users, posts, jobs, and job applications
                    </p>
                  </div>

                  <div className="h-72 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart
                        data={dailyActivity}
                        margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#f1f5f9"
                        />
                        <XAxis
                          dataKey="label"
                          tick={{ fontSize: 11, fill: "#64748b" }}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: "#64748b" }}
                        />
                        <Tooltip />
                        <Legend wrapperStyle={{ fontSize: "12px" }} />
                        <Area
                          type="monotone"
                          dataKey="users"
                          name="Users"
                          stroke="#2563EB"
                          fill="#2563EB"
                          fillOpacity={0.14}
                          strokeWidth={2}
                        />
                        <Area
                          type="monotone"
                          dataKey="posts"
                          name="Posts"
                          stroke="#6366F1"
                          fill="#6366F1"
                          fillOpacity={0.12}
                          strokeWidth={2}
                        />
                        <Area
                          type="monotone"
                          dataKey="jobs"
                          name="Jobs"
                          stroke="#10B981"
                          fill="#10B981"
                          fillOpacity={0.12}
                          strokeWidth={2}
                        />
                        <Area
                          type="monotone"
                          dataKey="applications"
                          name="Applications"
                          stroke="#F59E0B"
                          fill="#F59E0B"
                          fillOpacity={0.12}
                          strokeWidth={2}
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:col-span-4">
                  <div className="mb-4">
                    <h2 className="text-sm font-bold text-gray-900">
                      Users by Role
                    </h2>
                    <p className="text-xs text-gray-500">
                      Live account breakdown
                    </p>
                  </div>

                  {usersByRole.length === 0 ? (
                    <p className="py-20 text-center text-xs text-gray-400">
                      No users recorded yet
                    </p>
                  ) : (
                    <div className="h-72 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={usersByRole}
                            dataKey="value"
                            nameKey="name"
                            cx="50%"
                            cy="46%"
                            innerRadius={52}
                            outerRadius={80}
                            paddingAngle={3}
                          >
                            {usersByRole.map((entry) => (
                              <Cell key={entry.name} fill={entry.color} />
                            ))}
                          </Pie>
                          <Tooltip />
                          <Legend wrapperStyle={{ fontSize: "12px" }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>
              </div>

              {/* Row 2: Applications Pipeline + Jobs & Resume Template Usage */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                  <div className="mb-4">
                    <h2 className="text-sm font-bold text-gray-900">
                      Job Applications Pipeline
                    </h2>
                    <p className="text-xs text-gray-500">
                      Live count by hiring stage
                    </p>
                  </div>

                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={applicationsByStatus}
                        margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#f1f5f9"
                        />
                        <XAxis
                          dataKey="status"
                          tick={{ fontSize: 11, fill: "#64748b" }}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: "#64748b" }}
                        />
                        <Tooltip />
                        <Bar
                          dataKey="count"
                          name="Applications"
                          fill="#4F46E5"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>

                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                  <div className="mb-4">
                    <h2 className="text-sm font-bold text-gray-900">
                      Jobs by Employment Type
                    </h2>
                    <p className="text-xs text-gray-500">
                      Distribution across job categories
                    </p>
                  </div>

                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart
                        data={jobsByType}
                        margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                      >
                        <CartesianGrid
                          strokeDasharray="3 3"
                          stroke="#f1f5f9"
                        />
                        <XAxis
                          dataKey="type"
                          tick={{ fontSize: 11, fill: "#64748b" }}
                        />
                        <YAxis
                          allowDecimals={false}
                          tick={{ fontSize: 11, fill: "#64748b" }}
                        />
                        <Tooltip />
                        <Bar
                          dataKey="count"
                          name="Jobs"
                          fill="#10B981"
                          radius={[6, 6, 0, 0]}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              </div>

              {/* Row 3: Resume Template Usage + Live Recent Records */}
              <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:col-span-5">
                  <div className="mb-4">
                    <h2 className="text-sm font-bold text-gray-900">
                      Resume Template Usage
                    </h2>
                    <p className="text-xs text-gray-500">
                      Templates most used by candidates
                    </p>
                  </div>

                  {templateUsage.length === 0 ? (
                    <p className="py-16 text-center text-xs text-gray-400">
                      No resumes created yet
                    </p>
                  ) : (
                    <div className="h-60 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={templateUsage}
                          margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                        >
                          <CartesianGrid
                            strokeDasharray="3 3"
                            stroke="#f1f5f9"
                          />
                          <XAxis
                            dataKey="template"
                            tick={{ fontSize: 11, fill: "#64748b" }}
                          />
                          <YAxis
                            allowDecimals={false}
                            tick={{ fontSize: 11, fill: "#64748b" }}
                          />
                          <Tooltip />
                          <Bar
                            dataKey="count"
                            name="Resumes"
                            fill="#2563EB"
                            radius={[6, 6, 0, 0]}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </div>

                {/* Live Recent Records */}
                <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm lg:col-span-7">
                  <div className="mb-4 flex items-center justify-between">
                    <div>
                      <h2 className="text-sm font-bold text-gray-900">
                        Live Recent Activity
                      </h2>
                      <p className="text-xs text-gray-500">
                        Latest signups and job applications
                      </p>
                    </div>
                    <Link
                      to="/admin"
                      className="text-xs font-semibold text-indigo-600 hover:underline"
                    >
                      View all
                    </Link>
                  </div>

                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-400">
                        Latest Users
                      </h3>
                      <div className="space-y-2">
                        {(analytics?.recentUsers || []).map((u) => (
                          <div
                            key={u._id}
                            className="flex items-center justify-between gap-2 rounded-xl bg-gray-50 px-3 py-2"
                          >
                            <div className="min-w-0">
                              <p className="truncate text-xs font-semibold text-gray-800">
                                {u.name}
                              </p>
                              <p className="truncate text-[11px] capitalize text-gray-500">
                                {u.role}
                              </p>
                            </div>
                            <span
                              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                                STATUS_BADGES[u.status] ||
                                "bg-gray-100 text-gray-600"
                              }`}
                            >
                              {u.status}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-gray-400">
                        Latest Applications
                      </h3>
                      <div className="space-y-2">
                        {(analytics?.recentApplications || []).length === 0 ? (
                          <p className="rounded-xl bg-gray-50 px-3 py-4 text-center text-xs text-gray-400">
                            No applications yet
                          </p>
                        ) : (
                          (analytics?.recentApplications || []).map((app) => (
                            <div
                              key={app._id}
                              className="flex items-center justify-between gap-2 rounded-xl bg-gray-50 px-3 py-2"
                            >
                              <div className="min-w-0">
                                <p className="truncate text-xs font-semibold text-gray-800">
                                  {app.candidate?.name || "Candidate"}
                                </p>
                                <p className="truncate text-[11px] text-gray-500">
                                  {app.job?.title || "Job"}
                                </p>
                              </div>
                              <span
                                className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${
                                  STATUS_BADGES[app.status] ||
                                  "bg-gray-100 text-gray-600"
                                }`}
                              >
                                {app.status}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}
      </main>
    </div>
  );
}

export default AdminHome;
