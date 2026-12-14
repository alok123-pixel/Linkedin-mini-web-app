import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  Building2,
  Check,
  Clock,
  Loader2,
  MapPin,
  Search,
  UserCheck,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";

import Navbar from "../../components/layout/Navbar";
import Sidebar from "../../components/layout/Sidebar";
import VerifiedBadge from "../../components/common/VerifiedBadge";
import api from "../../services/api";
import { useDebounce } from "../../hooks/useDebounce";

function getDisplaySubtitle(person) {
  if (person.role === "company") {
    return person.profile?.industry || "Company";
  }
  return person.profile?.headline || "Candidate";
}

function getAvatarUrl(person) {
  return person.role === "company"
    ? person.profile?.logo
    : person.profile?.profileImage;
}

function getDisplayName(person) {
  if (person.role === "company" && person.profile?.companyName) {
    return person.profile.companyName;
  }
  return person.name;
}

function PersonAvatar({ person }) {
  const avatar = getAvatarUrl(person);
  const name = getDisplayName(person);

  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 text-base font-bold text-blue-700">
      {avatar ? (
        <img src={avatar} alt={name} className="h-full w-full object-cover" />
      ) : person.role === "company" ? (
        <Building2 size={20} />
      ) : (
        name?.charAt(0)?.toUpperCase() || "U"
      )}
    </div>
  );
}

function MyNetwork() {
  const [searchParams] = useSearchParams();
  const urlSearch = searchParams.get("search") || "";

  const [activeTab, setActiveTab] = useState("discover");
  const [people, setPeople] = useState([]);
  const [connections, setConnections] = useState([]);
  const [incoming, setIncoming] = useState([]);
  const [outgoing, setOutgoing] = useState([]);
  const [search, setSearch] = useState(urlSearch);
  const debouncedSearch = useDebounce(search, 300);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState(null);

  useEffect(() => {
    if (urlSearch) {
      Promise.resolve().then(() => setSearch(urlSearch));
    }
  }, [urlSearch]);

  const refreshAll = useCallback(async () => {
    const params = debouncedSearch.trim()
      ? { search: debouncedSearch.trim() }
      : {};
    const [peopleRes, connRes, reqRes] = await Promise.all([
      api.get("/network/people", { params }),
      api.get("/network/connections"),
      api.get("/network/requests"),
    ]);

    setPeople(peopleRes.data.people || []);
    setConnections(connRes.data.connections || []);
    setIncoming(reqRes.data.incoming || []);
    setOutgoing(reqRes.data.outgoing || []);
  }, [debouncedSearch]);

  useEffect(() => {
    let ignore = false;
    const controller = new AbortController();

    const loadNetwork = async () => {
      try {
        const params = debouncedSearch.trim()
          ? { search: debouncedSearch.trim() }
          : {};
        const [peopleRes, connRes, reqRes] = await Promise.all([
          api.get("/network/people", { params, signal: controller.signal }),
          api.get("/network/connections", { signal: controller.signal }),
          api.get("/network/requests", { signal: controller.signal }),
        ]);

        if (!ignore) {
          setPeople(peopleRes.data.people || []);
          setConnections(connRes.data.connections || []);
          setIncoming(reqRes.data.incoming || []);
          setOutgoing(reqRes.data.outgoing || []);
        }
      } catch (error) {
        if (!ignore && error?.code !== "ERR_CANCELED") {
          toast.error(
            error.response?.data?.message || "Unable to load network."
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadNetwork();

    return () => {
      ignore = true;
      controller.abort();
    };
  }, [debouncedSearch]);

  const handleConnect = async (userId) => {
    try {
      setBusyId(userId);
      await toast.promise(api.post(`/network/request/${userId}`), {
        loading: "Sending request...",
        success: "Connection request sent",
        error: (error) =>
          error.response?.data?.message || "Unable to send request.",
      });
      await refreshAll();
      window.dispatchEvent(new Event("network:updated"));
    } catch (error) {
      console.error("Connect error:", error);
    } finally {
      setBusyId(null);
    }
  };

  const handleRespond = async (requestId, action) => {
    try {
      setBusyId(requestId);
      await toast.promise(
        api.patch(`/network/requests/${requestId}`, { action }),
        {
          loading: "Updating request...",
          success:
            action === "accepted" ? "Connection accepted!" : "Request ignored",
          error: (error) =>
            error.response?.data?.message || "Unable to update request.",
        }
      );
      await refreshAll();
      window.dispatchEvent(new Event("network:updated"));
    } catch (error) {
      console.error("Respond error:", error);
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (connectionId, successMessage) => {
    try {
      setBusyId(connectionId);
      await toast.promise(api.delete(`/network/connections/${connectionId}`), {
        loading: "Updating connection...",
        success: successMessage,
        error: (error) =>
          error.response?.data?.message || "Unable to remove connection.",
      });
      await refreshAll();
      window.dispatchEvent(new Event("network:updated"));
    } catch (error) {
      console.error("Remove connection error:", error);
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f5f8]">
      <Navbar />

      <main className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-6 px-4 py-6 md:grid-cols-12">
        <div className="w-full md:col-span-4 lg:col-span-3 lg:sticky lg:top-24 lg:self-start">
          <Sidebar />
        </div>

        <div className="min-w-0 space-y-5 md:col-span-8 lg:col-span-9">
          {/* Header & Tabs */}
          <div className="flex flex-col justify-between gap-4 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm sm:flex-row sm:items-center">
            <div>
              <h1 className="flex items-center gap-2 text-xl font-bold text-gray-900">
                <Users size={22} className="text-blue-600" />
                My Network
              </h1>
              <p className="mt-1 text-sm text-gray-500">
                Connect with candidates and companies across the platform.
              </p>
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => setActiveTab("discover")}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  activeTab === "discover"
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                Discover
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("requests")}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  activeTab === "requests"
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                Requests ({incoming.length})
              </button>

              <button
                type="button"
                onClick={() => setActiveTab("connections")}
                className={`rounded-xl px-4 py-2 text-sm font-semibold transition ${
                  activeTab === "connections"
                    ? "bg-blue-50 text-blue-700"
                    : "text-gray-600 hover:bg-gray-100"
                }`}
              >
                Connections ({connections.length})
              </button>
            </div>
          </div>

          {activeTab === "discover" && (
            <div className="flex items-center gap-2 rounded-2xl border border-gray-200 bg-white px-4 py-3 shadow-sm">
              <Search size={18} className="text-gray-500" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search professionals or companies by name or email..."
                className="w-full bg-transparent text-sm text-gray-700 outline-none placeholder:text-gray-500"
              />
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-gray-200 bg-white py-16 text-gray-500 shadow-sm">
              <Loader2 className="animate-spin" size={20} />
              Loading network...
            </div>
          ) : activeTab === "discover" ? (
            people.length > 0 ? (
              <div className="grid gap-4 sm:grid-cols-2">
                {people.map((person) => (
                  <div
                    key={person._id}
                    className="flex flex-col justify-between rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
                  >
                    <div className="flex items-start gap-3">
                      <Link
                        to={`/profile/${person._id}`}
                        className="shrink-0 transition hover:opacity-85"
                      >
                        <PersonAvatar person={person} />
                      </Link>

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex min-w-0 items-center gap-1.5">
                            <Link
                              to={`/profile/${person._id}`}
                              className="truncate font-bold text-gray-900 hover:text-blue-600 hover:underline"
                            >
                              {getDisplayName(person)}
                            </Link>
                            {person.role === "company" && (
                              <VerifiedBadge
                                verified={Boolean(person.isVerified)}
                              />
                            )}
                          </div>
                          <span className="rounded-full bg-gray-100 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-gray-600">
                            {person.role}
                          </span>
                        </div>

                        <p className="mt-0.5 truncate text-xs text-gray-600">
                          {getDisplaySubtitle(person)}
                        </p>

                        {person.profile?.location && (
                          <p className="mt-1 flex items-center gap-1 text-xs text-gray-400">
                            <MapPin size={12} />
                            {person.profile.location}
                          </p>
                        )}
                      </div>
                    </div>

                    {person.profile?.skills?.length > 0 && (
                      <div className="mt-3 flex flex-wrap gap-1.5">
                        {person.profile.skills.slice(0, 4).map((skill, idx) => (
                          <span
                            key={`${skill}-${idx}`}
                            className="rounded-full bg-blue-50 px-2.5 py-0.5 text-xs font-medium text-blue-700"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    )}

                    <div className="mt-4 border-t border-gray-100 pt-3">
                      {person.connectionStatus === "connected" ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700">
                          <UserCheck size={15} />
                          Connected
                        </span>
                      ) : person.connectionStatus === "pending_sent" ? (
                        <button
                          type="button"
                          disabled={busyId === person.connectionId}
                          onClick={() =>
                            handleRemove(
                              person.connectionId,
                              "Connection request cancelled"
                            )
                          }
                          className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 px-3.5 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                        >
                          <Clock size={14} />
                          Pending (Cancel)
                        </button>
                      ) : person.connectionStatus === "pending_received" ? (
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={busyId === person.connectionId}
                            onClick={() =>
                              handleRespond(person.connectionId, "accepted")
                            }
                            className="inline-flex items-center gap-1 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                          >
                            <Check size={14} />
                            Accept
                          </button>

                          <button
                            type="button"
                            disabled={busyId === person.connectionId}
                            onClick={() =>
                              handleRespond(person.connectionId, "rejected")
                            }
                            className="inline-flex items-center gap-1 rounded-xl border border-gray-200 px-3.5 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                          >
                            <X size={14} />
                            Ignore
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          disabled={busyId === person._id}
                          onClick={() => handleConnect(person._id)}
                          className="inline-flex items-center gap-1.5 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                        >
                          <UserPlus size={14} />
                          Connect
                        </button>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center shadow-sm">
                <p className="text-base font-semibold text-gray-800">
                  No users found
                </p>
                <p className="mt-1 text-sm text-gray-500">
                  Try searching with a different name or email.
                </p>
              </div>
            )
          ) : activeTab === "requests" ? (
            <div className="space-y-6">
              {/* Incoming */}
              <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <h2 className="text-base font-bold text-gray-900">
                  Incoming Requests ({incoming.length})
                </h2>

                {incoming.length > 0 ? (
                  <div className="mt-4 divide-y divide-gray-100">
                    {incoming.map((req) => (
                      <div
                        key={req._id}
                        className="flex flex-col justify-between gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                      >
                        <div className="flex items-center gap-3">
                          <Link
                            to={`/profile/${req.user._id}`}
                            className="shrink-0 transition hover:opacity-85"
                          >
                            <PersonAvatar person={req.user} />
                          </Link>
                          <div>
                            <Link
                              to={`/profile/${req.user._id}`}
                              className="font-semibold text-gray-900 hover:text-blue-600 hover:underline"
                            >
                              {getDisplayName(req.user)}
                            </Link>
                            <p className="text-xs text-gray-500">
                              {getDisplaySubtitle(req.user)}
                            </p>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            to={`/profile/${req.user._id}`}
                            className="rounded-xl border border-gray-200 px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                          >
                            View Profile
                          </Link>

                          <button
                            type="button"
                            disabled={busyId === req._id}
                            onClick={() => handleRespond(req._id, "accepted")}
                            className="flex items-center gap-1 rounded-xl bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
                          >
                            <Check size={14} />
                            Accept
                          </button>

                          <button
                            type="button"
                            disabled={busyId === req._id}
                            onClick={() => handleRespond(req._id, "rejected")}
                            className="flex items-center gap-1 rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                          >
                            <X size={14} />
                            Ignore
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-gray-500">
                    No pending incoming requests.
                  </p>
                )}
              </section>

              {/* Outgoing */}
              <section className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
                <h2 className="text-base font-bold text-gray-900">
                  Sent Requests ({outgoing.length})
                </h2>

                {outgoing.length > 0 ? (
                  <div className="mt-4 divide-y divide-gray-100">
                    {outgoing.map((req) => (
                      <div
                        key={req._id}
                        className="flex flex-col justify-between gap-3 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                      >
                        <div className="flex items-center gap-3">
                          <Link
                            to={`/profile/${req.user._id}`}
                            className="shrink-0 transition hover:opacity-85"
                          >
                            <PersonAvatar person={req.user} />
                          </Link>
                          <div>
                            <Link
                              to={`/profile/${req.user._id}`}
                              className="font-semibold text-gray-900 hover:text-blue-600 hover:underline"
                            >
                              {getDisplayName(req.user)}
                            </Link>
                            <p className="text-xs text-gray-500">
                              {getDisplaySubtitle(req.user)}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          disabled={busyId === req._id}
                          onClick={() =>
                            handleRemove(
                              req._id,
                              "Connection request cancelled"
                            )
                          }
                          className="w-fit rounded-xl border border-gray-200 px-4 py-2 text-xs font-semibold text-gray-600 hover:bg-gray-50"
                        >
                          Cancel Request
                        </button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="mt-3 text-sm text-gray-500">
                    No pending sent requests.
                  </p>
                )}
              </section>
            </div>
          ) : connections.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {connections.map((conn) => (
                <div
                  key={conn._id}
                  className="flex items-center justify-between gap-3 rounded-2xl border border-gray-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Link
                      to={`/profile/${conn.user._id}`}
                      className="shrink-0 transition hover:opacity-85"
                    >
                      <PersonAvatar person={conn.user} />
                    </Link>
                    <div className="min-w-0">
                      <Link
                        to={`/profile/${conn.user._id}`}
                        className="block truncate font-bold text-gray-900 hover:text-blue-600 hover:underline"
                      >
                        {getDisplayName(conn.user)}
                      </Link>
                      <p className="truncate text-xs text-gray-500">
                        {getDisplaySubtitle(conn.user)}
                      </p>
                      <p className="mt-0.5 text-[11px] text-gray-400">
                        Connected{" "}
                        {new Date(conn.connectedAt).toLocaleDateString()}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    disabled={busyId === conn._id}
                    onClick={() =>
                      handleRemove(conn._id, "Connection removed")
                    }
                    className="flex shrink-0 items-center gap-1 rounded-xl border border-red-200 px-3 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
                  >
                    <UserMinus size={14} />
                    Remove
                  </button>
                </div>
              ))}
            </div>
          ) : (
            <div className="rounded-2xl border border-gray-200 bg-white p-12 text-center shadow-sm">
              <p className="text-base font-semibold text-gray-800">
                No connections yet
              </p>
              <p className="mt-1 text-sm text-gray-500">
                Explore the Discover tab to connect with professionals.
              </p>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}

export default MyNetwork;
