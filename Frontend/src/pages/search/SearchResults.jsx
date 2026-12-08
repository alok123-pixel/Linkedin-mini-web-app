import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Building2,
  Check,
  Clock,
  Loader2,
  MapPin,
  Search,
  UserPlus,
  Users,
} from "lucide-react";

import Navbar from "../../components/layout/Navbar";
import Sidebar from "../../components/layout/Sidebar";
import VerifiedBadge from "../../components/common/VerifiedBadge";
import JobCard from "../../components/jobs/JobCard";
import ApplyJobModal from "../../components/jobs/ApplyJobModal";
import PostCard from "../../components/feed/PostCard";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

function PersonResultCard({ item, onConnect, connectingId, canConnect = true }) {
  const isCompany = item.role === "company";
  const displayName =
    isCompany && item.profile?.companyName
      ? item.profile.companyName
      : item.name;
  const avatar = isCompany ? item.profile?.logo : item.profile?.profileImage;
  const subtitle = isCompany
    ? item.profile?.industry || "Company"
    : item.profile?.headline || "Candidate";

  return (
    <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
      <div className="flex items-start gap-3.5">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-base font-bold text-blue-700">
          {avatar ? (
            <img
              src={avatar}
              alt={displayName}
              className="h-full w-full object-cover"
            />
          ) : isCompany ? (
            <Building2 size={20} />
          ) : (
            displayName?.charAt(0)?.toUpperCase() || "U"
          )}
        </div>

        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="text-sm font-bold text-gray-900">{displayName}</h3>
            {isCompany && (
              <VerifiedBadge verified={Boolean(item.isVerified)} />
            )}
            <span className="rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-semibold capitalize text-gray-600">
              {item.role}
            </span>
          </div>
          <p className="mt-0.5 text-xs text-gray-600">{subtitle}</p>
          {item.profile?.location && (
            <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
              <MapPin size={12} />
              {item.profile.location}
            </p>
          )}
        </div>
      </div>

      {canConnect && (
        <div className="shrink-0">
          {item.connectionStatus === "connected" ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-50 px-3.5 py-2 text-xs font-semibold text-emerald-700">
              <Check size={14} />
              Connected
            </span>
          ) : item.connectionStatus === "pending_sent" ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 px-3.5 py-2 text-xs font-semibold text-amber-700">
              <Clock size={14} />
              Pending
            </span>
          ) : item.connectionStatus === "pending_received" ? (
            <span className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-50 px-3.5 py-2 text-xs font-semibold text-indigo-700">
              <Users size={14} />
              Sent you a request
            </span>
          ) : (
            <button
              type="button"
              disabled={connectingId === item._id}
              onClick={() => onConnect(item._id)}
              className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              <UserPlus size={14} />
              {connectingId === item._id ? "Sending..." : "Connect"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function SearchResults() {
  const { user } = useAuth();
  const isCandidate = user?.role === "candidate";
  const [searchParams, setSearchParams] = useSearchParams();

  const query = searchParams.get("q") || "";
  const activeTab = searchParams.get("tab") || "all";

  const [loading, setLoading] = useState(false);
  const [connectingId, setConnectingId] = useState(null);
  const [applyingJob, setApplyingJob] = useState(null);
  const [submittingApplication, setSubmittingApplication] = useState(false);

  const [results, setResults] = useState({
    people: [],
    companies: [],
    jobs: [],
    posts: [],
  });

  useEffect(() => {
    const trimmed = query.trim();
    if (!trimmed) return undefined;

    let ignore = false;

    const runSearch = async () => {
      setLoading(true);
      try {
        const response = await api.get("/search", {
          params: { q: trimmed, limit: 20 },
        });
        if (!ignore) {
          setResults({
            people: response.data?.people || [],
            companies: response.data?.companies || [],
            jobs: response.data?.jobs || [],
            posts: response.data?.posts || [],
          });
        }
      } catch (error) {
        if (!ignore) {
          toast.error(
            error.response?.data?.message || "Unable to load search results."
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    runSearch();
    return () => {
      ignore = true;
    };
  }, [query]);

  const handleTabChange = (tab) => {
    const nextParams = new URLSearchParams(searchParams);
    nextParams.set("tab", tab);
    setSearchParams(nextParams);
  };

  const handleConnect = async (targetUserId) => {
    try {
      setConnectingId(targetUserId);
      await api.post(`/network/request/${targetUserId}`);
      toast.success("Connection request sent");

      const updateList = (list) =>
        list.map((item) =>
          item._id === targetUserId
            ? { ...item, connectionStatus: "pending_sent" }
            : item
        );

      setResults((prev) => ({
        ...prev,
        people: updateList(prev.people),
        companies: updateList(prev.companies),
      }));
    } catch (error) {
      toast.error(
        error.response?.data?.message || "Could not send connection request."
      );
    } finally {
      setConnectingId(null);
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
            error.response?.data?.message || "Unable to submit application.",
        }
      );
      setApplyingJob(null);
    } catch (error) {
      console.error("Apply error:", error);
    } finally {
      setSubmittingApplication(false);
    }
  };

  const totalCount =
    results.people.length +
    results.companies.length +
    results.jobs.length +
    results.posts.length;

  const tabs = [
    { id: "all", label: "All", count: totalCount },
    { id: "people", label: "People", count: results.people.length },
    { id: "companies", label: "Companies", count: results.companies.length },
    { id: "jobs", label: "Jobs", count: results.jobs.length },
    { id: "posts", label: "Posts", count: results.posts.length },
  ];

  const showPeople = activeTab === "all" || activeTab === "people";
  const showCompanies = activeTab === "all" || activeTab === "companies";
  const showJobs = activeTab === "all" || activeTab === "jobs";
  const showPosts = activeTab === "all" || activeTab === "posts";

  return (
    <div className="min-h-screen bg-[#f3f5f8]">
      <Navbar />

      <main className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-6 px-4 py-6 md:grid-cols-12">
        <div className="w-full md:col-span-4 lg:col-span-3 lg:sticky lg:top-24 lg:self-start">
          <Sidebar />
        </div>

        <section className="space-y-4 md:col-span-8 lg:col-span-9">
          {/* Header & Tabs */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                <Search size={21} />
              </div>
              <div>
                <h1 className="text-lg font-bold text-gray-900">
                  {query.trim()
                    ? `Search results for "${query.trim()}"`
                    : "Search Brighter"}
                </h1>
                <p className="text-xs text-gray-500">
                  Explore people, companies, active job openings, and posts.
                </p>
              </div>
            </div>

            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-gray-100 pt-4">
              {tabs.map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => handleTabChange(tab.id)}
                  className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                    activeTab === tab.id
                      ? "bg-blue-600 text-white"
                      : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                  }`}
                >
                  {tab.label} ({tab.count})
                </button>
              ))}
            </div>
          </div>

          {/* Results Body */}
          {!query.trim() ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center shadow-sm">
              <Search size={32} className="mx-auto mb-3 text-gray-300" />
              <p className="text-base font-semibold text-gray-800">
                Start typing in the navbar search bar
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Find professionals, companies, job opportunities, or posts.
              </p>
            </div>
          ) : loading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white py-14 text-gray-500 shadow-sm">
              <Loader2 size={20} className="animate-spin text-blue-600" />
              Searching...
            </div>
          ) : totalCount === 0 ? (
            <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center shadow-sm">
              <p className="text-base font-semibold text-gray-800">
                No results found for &ldquo;{query.trim()}&rdquo;
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Try searching with a different name, skill, job title, or
                location.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              {showPeople && results.people.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500">
                    People
                  </h2>
                  {results.people.map((person) => (
                    <PersonResultCard
                      key={person._id}
                      item={person}
                      onConnect={handleConnect}
                      connectingId={connectingId}
                      canConnect={user?.role !== "admin"}
                    />
                  ))}
                </div>
              )}

              {showCompanies && results.companies.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500">
                    Companies
                  </h2>
                  {results.companies.map((company) => (
                    <PersonResultCard
                      key={company._id}
                      item={company}
                      onConnect={handleConnect}
                      connectingId={connectingId}
                      canConnect={user?.role !== "admin"}
                    />
                  ))}
                </div>
              )}

              {showJobs && results.jobs.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500">
                    Jobs
                  </h2>
                  {results.jobs.map((job) => (
                    <JobCard
                      key={job._id}
                      job={job}
                      isCandidate={isCandidate}
                      onApply={setApplyingJob}
                    />
                  ))}
                </div>
              )}

              {showPosts && results.posts.length > 0 && (
                <div className="space-y-3">
                  <h2 className="text-sm font-bold uppercase tracking-wider text-gray-500">
                    Posts
                  </h2>
                  {results.posts.map((post) => (
                    <PostCard
                      key={post._id}
                      post={post}
                      onPostUpdated={(updated) =>
                        setResults((prev) => ({
                          ...prev,
                          posts: prev.posts.map((p) =>
                            p._id === updated._id ? { ...p, ...updated } : p
                          ),
                        }))
                      }
                      onPostDeleted={(deletedId) =>
                        setResults((prev) => ({
                          ...prev,
                          posts: prev.posts.filter((p) => p._id !== deletedId),
                        }))
                      }
                    />
                  ))}
                </div>
              )}
            </div>
          )}
        </section>
      </main>

      {applyingJob && (
        <ApplyJobModal
          job={applyingJob}
          submitting={submittingApplication}
          onClose={() => setApplyingJob(null)}
          onSubmit={handleApplySubmit}
        />
      )}
    </div>
  );
}

export default SearchResults;
