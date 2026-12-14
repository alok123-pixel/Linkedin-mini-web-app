import { useCallback, useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  BriefcaseBusiness,
  Building2,
  Calendar,
  Check,
  Clock,
  Globe,
  GraduationCap,
  Loader2,
  Mail,
  MapPin,
  Newspaper,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import UserAvatar from "../../components/common/UserAvatar";
import VerifiedBadge from "../../components/common/VerifiedBadge";
import CompanyHierarchySection, {
  CompanyHierarchyBadge,
} from "../../components/company/CompanyHierarchySection";
import api from "../../services/api";

function normalizeWebsiteUrl(url) {
  if (!url) return "";
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

function formatFullLocation(profile) {
  const details = profile?.locationDetails;
  if (details) {
    const cityStateZip = [details.city, details.state, details.postalCode]
      .map((part) => part?.trim())
      .filter(Boolean)
      .join(", ");
    const fullParts = [
      details.addressLine?.trim(),
      cityStateZip,
      details.country?.trim(),
    ].filter(Boolean);
    if (fullParts.length > 0) {
      return fullParts.join(" · ");
    }
  }
  return profile?.location || "";
}

function formatMonthYear(dateValue) {
  if (!dateValue) return "";
  const date = new Date(dateValue);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    month: "short",
    year: "numeric",
  });
}

function UserProfile() {
  const { userId } = useParams();
  const navigate = useNavigate();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [busyAction, setBusyAction] = useState(false);

  const refreshProfile = useCallback(async () => {
    const response = await api.get(`/network/profile/${userId}`);
    setData(response.data);
  }, [userId]);

  useEffect(() => {
    let ignore = false;

    const loadProfile = async () => {
      try {
        const response = await api.get(`/network/profile/${userId}`);
        if (ignore) return;
        setError("");
        setData(response.data);
      } catch (err) {
        if (ignore) return;
        setData(null);
        setError(
          err.response?.data?.message || "Unable to load profile details."
        );
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      ignore = true;
    };
  }, [userId]);

  const handleConnect = async () => {
    try {
      setBusyAction(true);
      await toast.promise(api.post(`/network/request/${userId}`), {
        loading: "Sending request...",
        success: "Connection request sent",
        error: (err) =>
          err.response?.data?.message || "Unable to send request.",
      });
      await refreshProfile();
      window.dispatchEvent(new Event("network:updated"));
    } catch (err) {
      console.error("Connect error:", err);
    } finally {
      setBusyAction(false);
    }
  };

  const handleRespond = async (action) => {
    const connectionId = data?.connection?.connectionId;
    if (!connectionId) return;

    try {
      setBusyAction(true);
      await toast.promise(
        api.patch(`/network/requests/${connectionId}`, { action }),
        {
          loading: "Updating request...",
          success:
            action === "accepted" ? "Connection accepted!" : "Request ignored",
          error: (err) =>
            err.response?.data?.message || "Unable to update request.",
        }
      );
      await refreshProfile();
      window.dispatchEvent(new Event("network:updated"));
    } catch (err) {
      console.error("Respond error:", err);
    } finally {
      setBusyAction(false);
    }
  };

  const handleRemoveConnection = async (successMessage) => {
    const connectionId = data?.connection?.connectionId;
    if (!connectionId) return;

    try {
      setBusyAction(true);
      await toast.promise(api.delete(`/network/connections/${connectionId}`), {
        loading: "Updating connection...",
        success: successMessage,
        error: (err) =>
          err.response?.data?.message || "Unable to update connection.",
      });
      await refreshProfile();
      window.dispatchEvent(new Event("network:updated"));
    } catch (err) {
      console.error("Remove connection error:", err);
    } finally {
      setBusyAction(false);
    }
  };

  const targetUser = data?.user;
  const profile = data?.profile;
  const companyHierarchy = data?.companyHierarchy || null;
  const stats = data?.stats || {};
  const connection = data?.connection || {};
  const activeJobs = data?.activeJobs || [];

  const isCompany = targetUser?.role === "company";
  const displayName =
    isCompany && profile?.companyName
      ? profile.companyName
      : targetUser?.name || "Member";
  const avatarSrc = isCompany ? profile?.logo : profile?.profileImage;
  const locationDisplay = formatFullLocation(profile);

  return (
    <div className="min-w-0 space-y-5 md:col-span-8 lg:col-span-9">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <button
              type="button"
              onClick={() => navigate("/network")}
              className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50"
            >
              <ArrowLeft size={14} />
              Back to My Network
            </button>
          </div>

          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white py-16 text-gray-500 shadow-sm">
              <Loader2 className="animate-spin" size={20} />
              Loading profile details...
            </div>
          ) : error || !targetUser ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center shadow-sm">
              <p className="text-base font-semibold text-gray-800">
                {error || "Profile not found"}
              </p>
              <Link
                to="/network"
                className="mt-4 inline-flex rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Go to My Network
              </Link>
            </div>
          ) : (
            <>
              {/* Profile Header Card */}
              <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
                <div className="h-32 bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-500" />

                <div className="px-6 pb-6">
                  <div className="-mt-12 flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
                    <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-blue-100 text-3xl font-bold text-blue-700 shadow-sm">
                      <UserAvatar
                        src={avatarSrc}
                        name={displayName}
                        role={targetUser.role}
                        fallbackIconSize={34}
                      />
                    </div>

                    {/* Connection / Action Controls */}
                    <div className="flex flex-wrap items-center gap-2">
                      {connection.connectionStatus === "self" ? (
                        <Link
                          to={
                            isCompany
                              ? "/company/profile"
                              : "/candidate/profile"
                          }
                          className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700"
                        >
                          Edit My Profile
                        </Link>
                      ) : connection.connectionStatus === "pending_received" ? (
                        <>
                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={() => handleRespond("accepted")}
                            className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                          >
                            <Check size={15} />
                            Accept Request
                          </button>

                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={() => handleRespond("rejected")}
                            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
                          >
                            <X size={15} />
                            Ignore
                          </button>
                        </>
                      ) : connection.connectionStatus === "pending_sent" ? (
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={() =>
                            handleRemoveConnection(
                              "Connection request cancelled"
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 transition hover:bg-gray-50 disabled:opacity-50"
                        >
                          <Clock size={14} />
                          Pending (Cancel Request)
                        </button>
                      ) : connection.connectionStatus === "connected" ? (
                        <>
                          <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700">
                            <UserCheck size={14} />
                            Connected
                          </span>
                          <button
                            type="button"
                            disabled={busyAction}
                            onClick={() =>
                              handleRemoveConnection("Connection removed")
                            }
                            className="inline-flex items-center gap-1.5 rounded-xl border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                          >
                            <UserMinus size={14} />
                            Remove
                          </button>
                        </>
                      ) : (
                        <button
                          type="button"
                          disabled={busyAction}
                          onClick={handleConnect}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
                        >
                          <UserPlus size={14} />
                          Connect
                        </button>
                      )}
                    </div>
                  </div>

                  {connection.connectionStatus === "pending_received" && (
                    <div className="mt-4 rounded-xl border border-blue-200 bg-blue-50/70 px-4 py-2.5 text-xs font-medium text-blue-800">
                      {displayName} sent you a connection request. Review their
                      full profile below before accepting or ignoring.
                    </div>
                  )}

                  <div className="mt-4 flex flex-wrap items-center gap-2.5">
                    <h1 className="text-2xl font-bold text-gray-900">
                      {displayName}
                    </h1>
                    {isCompany && (
                      <VerifiedBadge
                        verified={Boolean(targetUser.isVerified)}
                        variant="pill"
                        showPending
                      />
                    )}
                    {isCompany && (
                      <CompanyHierarchyBadge hierarchy={companyHierarchy} />
                    )}
                    <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-gray-600">
                      {targetUser.role}
                    </span>
                  </div>

                  <p className="mt-1 text-sm text-gray-600">
                    {isCompany
                      ? profile?.industry || "Company"
                      : profile?.headline || "Candidate"}
                  </p>

                  <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-gray-500">
                    <span className="flex items-center gap-1.5">
                      <Mail size={14} />
                      {targetUser.email}
                    </span>

                    {locationDisplay && (
                      <span className="flex items-center gap-1.5">
                        <MapPin size={14} />
                        {locationDisplay}
                      </span>
                    )}

                    {targetUser.createdAt && (
                      <span className="flex items-center gap-1.5">
                        <Calendar size={14} />
                        Joined{" "}
                        {new Date(targetUser.createdAt).toLocaleDateString()}
                      </span>
                    )}
                  </div>

                  {/* Stats Strip */}
                  <div className="mt-5 grid grid-cols-2 gap-3 border-t border-gray-100 pt-4 sm:grid-cols-3">
                    <div className="rounded-xl bg-blue-50/60 px-4 py-3">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-blue-700">
                        <Users size={14} />
                        Connections
                      </p>
                      <p className="mt-1 text-xl font-bold text-gray-900">
                        {stats.connectionsCount ?? 0}
                      </p>
                    </div>

                    {connection.connectionStatus !== "self" && (
                      <div className="rounded-xl bg-indigo-50/60 px-4 py-3">
                        <p className="flex items-center gap-1.5 text-xs font-semibold text-indigo-700">
                          <UserCheck size={14} />
                          Mutual Connections
                        </p>
                        <p className="mt-1 text-xl font-bold text-gray-900">
                          {stats.mutualConnectionsCount ?? 0}
                        </p>
                      </div>
                    )}

                    <div className="rounded-xl bg-gray-50 px-4 py-3">
                      <p className="flex items-center gap-1.5 text-xs font-semibold text-gray-600">
                        <Newspaper size={14} />
                        Posts Shared
                      </p>
                      <p className="mt-1 text-xl font-bold text-gray-900">
                        {stats.postsCount ?? 0}
                      </p>
                    </div>
                  </div>
                </div>
              </section>

              {/* About */}
              <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-bold text-gray-900">
                  {isCompany ? "About Company" : "About"}
                </h2>
                <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-gray-600">
                  {(isCompany ? profile?.description : profile?.about) ||
                    "No bio provided yet."}
                </p>
              </section>

              {isCompany ? (
                <>
                  {/* Company Overview */}
                  <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                      <Building2 size={20} className="text-blue-600" />
                      Company Overview
                    </h2>

                    <dl className="mt-4 grid gap-4 sm:grid-cols-2">
                      <div className="rounded-xl bg-gray-50 p-4">
                        <dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                          Industry
                        </dt>
                        <dd className="mt-1 text-sm font-medium text-gray-800">
                          {profile?.industry || "Not specified"}
                        </dd>
                      </div>

                      <div className="rounded-xl bg-gray-50 p-4">
                        <dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                          Company Size
                        </dt>
                        <dd className="mt-1 text-sm font-medium text-gray-800">
                          {profile?.employeeCount
                            ? `${profile.employeeCount} employees`
                            : "Not specified"}
                        </dd>
                      </div>

                      <div className="rounded-xl bg-gray-50 p-4">
                        <dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                          Location
                        </dt>
                        <dd className="mt-1 text-sm font-medium text-gray-800">
                          {locationDisplay || "Not specified"}
                        </dd>
                      </div>

                      <div className="rounded-xl bg-gray-50 p-4">
                        <dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                          Website
                        </dt>
                        <dd className="mt-1 text-sm font-medium text-gray-800">
                          {profile?.website ? (
                            <a
                              href={normalizeWebsiteUrl(profile.website)}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-blue-600 hover:underline"
                            >
                              <Globe size={14} />
                              {profile.website}
                            </a>
                          ) : (
                            "Not specified"
                          )}
                        </dd>
                      </div>
                    </dl>
                  </section>

                  <CompanyHierarchySection
                    hierarchy={companyHierarchy}
                    companyName={displayName}
                  />

                  {/* Active Jobs */}
                  {activeJobs.length > 0 && (
                    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                          <BriefcaseBusiness
                            size={20}
                            className="text-blue-600"
                          />
                          Active Job Openings ({activeJobs.length})
                        </h2>

                        <Link
                          to="/jobs"
                          className="text-xs font-semibold text-blue-600 hover:underline"
                        >
                          View in Jobs
                        </Link>
                      </div>

                      <div className="mt-4 grid gap-3 sm:grid-cols-2">
                        {activeJobs.map((job) => (
                          <Link
                            key={job._id}
                            to={`/jobs?search=${encodeURIComponent(job.title)}`}
                            className="rounded-xl border border-gray-200 p-4 transition hover:border-blue-300 hover:bg-blue-50/30"
                          >
                            <h3 className="font-semibold text-gray-900">
                              {job.title}
                            </h3>
                            <p className="mt-1 text-xs text-gray-500">
                              {job.location} · {job.employmentType}
                            </p>
                            {job.department && (
                              <span className="mt-2 inline-block rounded-full bg-indigo-50 px-2.5 py-0.5 text-[11px] font-semibold text-indigo-700">
                                {job.department}
                              </span>
                            )}
                          </Link>
                        ))}
                      </div>
                    </section>
                  )}
                </>
              ) : (
                <>
                  {/* Candidate Skills */}
                  <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h2 className="text-lg font-bold text-gray-900">Skills</h2>
                    {profile?.skills?.length > 0 ? (
                      <div className="mt-4 flex flex-wrap gap-2">
                        {profile.skills.map((skill, idx) => (
                          <span
                            key={`${skill}-${idx}`}
                            className="rounded-full bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-700"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-3 text-sm text-gray-500">
                        No skills listed yet.
                      </p>
                    )}
                  </section>

                  {/* Candidate Experience */}
                  <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                      <BriefcaseBusiness size={20} className="text-blue-600" />
                      Experience
                    </h2>

                    {profile?.experience?.length > 0 ? (
                      <div className="mt-4 space-y-4">
                        {profile.experience.map((item, idx) => (
                          <div
                            key={`${item.companyName}-${item.position}-${idx}`}
                            className="rounded-xl border border-gray-100 bg-gray-50/70 p-4"
                          >
                            <h3 className="font-bold text-gray-900">
                              {item.position || "Role"}
                            </h3>
                            <p className="text-sm font-medium text-gray-700">
                              {item.companyName}
                              {item.employementType
                                ? ` · ${item.employementType}`
                                : ""}
                            </p>
                            <p className="mt-1 text-xs text-gray-500">
                              {formatMonthYear(item.startDate) || "Start"} –{" "}
                              {item.currentlyWorking
                                ? "Present"
                                : formatMonthYear(item.endDate) || "End"}
                            </p>
                            {item.description && (
                              <p className="mt-2 whitespace-pre-wrap text-sm text-gray-600">
                                {item.description}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-3 text-sm text-gray-500">
                        No work experience added yet.
                      </p>
                    )}
                  </section>

                  {/* Candidate Education */}
                  <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
                    <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
                      <GraduationCap size={20} className="text-blue-600" />
                      Education
                    </h2>

                    {profile?.education?.length > 0 ? (
                      <div className="mt-4 space-y-4">
                        {profile.education.map((item, idx) => (
                          <div
                            key={`${item.institution}-${item.degree}-${idx}`}
                            className="rounded-xl border border-gray-100 bg-gray-50/70 p-4"
                          >
                            <h3 className="font-bold text-gray-900">
                              {item.institution}
                            </h3>
                            <p className="text-sm font-medium text-gray-700">
                              {[item.degree, item.fieldOfStudy]
                                .filter(Boolean)
                                .join(" · ")}
                            </p>
                            {(item.startDate || item.endDate) && (
                              <p className="mt-1 text-xs text-gray-500">
                                {formatMonthYear(item.startDate) || "Start"} –{" "}
                                {formatMonthYear(item.endDate) || "Present"}
                              </p>
                            )}
                            {item.description && (
                              <p className="mt-2 whitespace-pre-wrap text-sm text-gray-600">
                                {item.description}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-3 text-sm text-gray-500">
                        No education details added yet.
                      </p>
                    )}
                  </section>
                </>
              )}
            </>
          )}
    </div>
  );
}

export default UserProfile;
