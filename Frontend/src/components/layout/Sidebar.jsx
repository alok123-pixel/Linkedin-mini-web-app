
import { useEffect, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import {
  UserRound,
  Users,
  BriefcaseBusiness,
  Newspaper,
  Bookmark,
  Sparkles,
  FileText,
  Bell,
  ShieldCheck,
  House,
  LayoutList,
  Plus,
  SquarePen,
} from "lucide-react";

import { useAuth } from "../../context/authContextObject";
import { useNotifications } from "../../context/notificationContextObject";
import api from "../../services/api";
import UserAvatar from "../common/UserAvatar";
import CreatePostModal from "../feed/CreatePostModal";

function Sidebar() {
  const { user } = useAuth();
  const { unreadCount } = useNotifications() || {};
  const isCandidate = user?.role === "candidate";
  const canCreatePost = user?.role === "candidate" || user?.role === "company";
  const userId = user?.id || user?._id;
  const [showCreatePostModal, setShowCreatePostModal] = useState(false);

  const [candidateDetails, setCandidateDetails] = useState({
    headline: "",
    skills: [],
    connectionsCount: 0,
    loaded: false,
  });

  useEffect(() => {
    if (!isCandidate || !userId) return undefined;

    let ignore = false;

    const loadCandidateSummary = async () => {
      try {
        const response = await api.get(`/network/profile/${userId}`);
        if (ignore) return;
        setCandidateDetails({
          headline: response.data?.profile?.headline || "",
          skills: Array.isArray(response.data?.profile?.skills)
            ? response.data.profile.skills
            : [],
          connectionsCount: response.data?.stats?.connectionsCount ?? 0,
          loaded: true,
        });
      } catch {
        if (!ignore) {
          setCandidateDetails((prev) => ({ ...prev, loaded: true }));
        }
      }
    };

    loadCandidateSummary();
    window.addEventListener("network:updated", loadCandidateSummary);

    return () => {
      ignore = true;
      window.removeEventListener("network:updated", loadCandidateSummary);
    };
  }, [isCandidate, userId]);

  const profilePath =
    user?.role === "candidate"
      ? "/candidate/profile"
      : user?.role === "company"
        ? "/company/profile"
        : null;

  const menuItems = [
    user?.role === "admin"
      ? {
          name: "Home",
          path: "/admin/home",
          icon: House,
        }
      : {
          name: "Feed",
          path: "/feed",
          icon: Newspaper,
        },
    ...(profilePath
      ? [
          {
            name: "Profile",
            path: profilePath,
            icon: UserRound,
          },
        ]
      : []),
    ...(user?.role !== "admin"
      ? [
          {
            name: "My Network",
            path: "/network",
            icon: Users,
          },
        ]
      : []),
    {
      name: "Jobs",
      path: "/jobs",
      icon: BriefcaseBusiness,
    },
    ...(canCreatePost
      ? [
          {
            name: "My Posts",
            path: "/my-posts",
            icon: LayoutList,
          },
          {
            name: "Saved Posts",
            path: "/saved-posts",
            icon: Bookmark,
          },
        ]
      : []),
    {
      name: "Notifications",
      path: "/notifications",
      icon: Bell,
      badge: unreadCount > 0 ? unreadCount : 0,
    },
    ...(user?.role === "candidate"
      ? [
          {
            name: "Resume Builder",
            path: "/resume-builder",
            icon: FileText,
          },
        ]
      : []),
    ...(user?.role === "admin"
      ? [
          {
            name: "Admin Dashboard",
            path: "/admin",
            icon: ShieldCheck,
          },
        ]
      : []),
  ];

  return (
    <aside className="w-full space-y-4">

      {/* Profile Card */}
      <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">

        {/* Cover Banner */}
        <div className="relative h-24 bg-gradient-to-r from-blue-600 via-blue-500 to-indigo-500">
          <div className="absolute inset-0 opacity-20">
            <div className="absolute -right-5 -top-10 h-32 w-32 rounded-full border-[20px] border-white" />
            <div className="absolute -bottom-12 left-10 h-28 w-28 rounded-full border-[16px] border-white" />
          </div>
        </div>

        {/* User Information */}
        <div className="px-5 pb-5 text-center">

          {/* Avatar */}
          <div className="-mt-11 relative mx-auto flex h-20 w-20 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-blue-100 text-2xl font-bold text-blue-700 shadow-sm">
            <UserAvatar
              src={user?.profileImage}
              name={user?.name}
              role={user?.role}
              fallbackIconSize={28}
            />
          </div>

          <h2 className="mt-3 text-base font-bold text-gray-900">
            {user?.name || "Your Name"}
          </h2>

          {isCandidate ? (
            <>
              {candidateDetails.headline && (
                <p className="mt-1 line-clamp-2 text-xs font-medium text-gray-600">
                  {candidateDetails.headline}
                </p>
              )}

              <p className="mt-1.5 break-all text-xs text-gray-500">
                {user?.email}
              </p>

              <div className="my-4 border-t border-gray-100" />

              <div className="space-y-3 text-left">
                <Link
                  to="/network"
                  className="flex items-center justify-between rounded-xl bg-gray-50 px-3.5 py-2.5 text-xs transition hover:bg-blue-50/70"
                >
                  <span className="flex items-center gap-2 font-medium text-gray-600">
                    <Users size={14} className="text-blue-600" />
                    Connections
                  </span>
                  <span className="font-bold text-blue-600">
                    {candidateDetails.loaded
                      ? candidateDetails.connectionsCount
                      : "—"}
                  </span>
                </Link>

                <div className="rounded-xl bg-gray-50 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-gray-700">
                      Skills
                    </span>
                    {candidateDetails.skills.length > 0 && (
                      <Link
                        to="/candidate/profile?edit=true&section=skills"
                        title="Add or edit skills"
                        aria-label="Add or edit skills"
                        className="flex h-6 w-6 items-center justify-center rounded-full bg-white text-blue-600 shadow-sm ring-1 ring-gray-200 transition hover:bg-blue-600 hover:text-white"
                      >
                        <Plus size={13} />
                      </Link>
                    )}
                  </div>

                  {candidateDetails.skills.length > 0 ? (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {candidateDetails.skills.slice(0, 6).map((skill, idx) => (
                        <span
                          key={`${skill}-${idx}`}
                          className="rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-medium text-blue-700"
                        >
                          {skill}
                        </span>
                      ))}
                      {candidateDetails.skills.length > 6 && (
                        <Link
                          to="/candidate/profile"
                          className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-medium text-gray-600 ring-1 ring-gray-200 hover:text-blue-600"
                        >
                          +{candidateDetails.skills.length - 6} more
                        </Link>
                      )}
                    </div>
                  ) : (
                    <Link
                      to="/candidate/profile?edit=true&section=skills"
                      className="mt-2.5 flex w-full items-center justify-center gap-1.5 rounded-lg border border-dashed border-blue-300 bg-white px-3 py-2 text-xs font-semibold text-blue-600 transition hover:bg-blue-50"
                    >
                      <Plus size={14} />
                      Add Skill
                    </Link>
                  )}
                </div>
              </div>
            </>
          ) : (
            <>
              <span className="mt-2 inline-block rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold capitalize text-blue-700">
                {user?.role || "Member"}
              </span>

              <p className="mt-3 break-all text-xs text-gray-500">
                {user?.email}
              </p>

              <div className="my-4 border-t border-gray-100" />

              <div className="flex items-center justify-center gap-2 text-xs text-gray-500">
                <Sparkles size={15} className="text-blue-500" />
                <span>Build your professional presence</span>
              </div>
            </>
          )}

        </div>
      </div>

      {/* Quick Create Post Action */}
      {canCreatePost && (
        <button
          type="button"
          onClick={() => setShowCreatePostModal(true)}
          className="flex w-full items-center justify-center gap-2 rounded-2xl bg-blue-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-blue-700 active:scale-[0.99]"
        >
          <SquarePen size={17} />
          Create Post
        </button>
      )}

      {/* Navigation Card */}
      <div className="rounded-2xl border border-gray-200 bg-white p-3 shadow-sm">

        <div className="mb-3 px-3 pt-2">
          <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400">
            Navigation
          </h3>
        </div>

        <nav className="space-y-1">

          {menuItems.map((item) => {
            const Icon = item.icon;

            if (item.comingSoon) {
              return (
                <div
                  key={item.name}
                  className="flex cursor-not-allowed items-center justify-between rounded-xl px-3 py-3 text-sm text-gray-400"
                >
                  <span className="flex items-center gap-3">
                    <Icon size={19} />
                    <span className="font-medium">{item.name}</span>
                  </span>

                  <span className="rounded-full bg-gray-100 px-2 py-1 text-[10px] font-semibold text-gray-400">
                    Soon
                  </span>
                </div>
              );
            }

            return (
              <NavLink
                key={item.name}
                to={item.path}
                end
                className={({ isActive }) =>
                  `group flex items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold transition-all duration-200 ${
                    isActive
                      ? "bg-blue-50 text-blue-700"
                      : "text-gray-600 hover:bg-gray-50 hover:text-blue-600"
                  }`
                }
              >
                <span className="flex items-center gap-3">
                  <Icon size={19} />
                  {item.name}
                </span>
                {item.badge > 0 && (
                  <span className="rounded-full bg-red-500 px-2 py-0.5 text-[11px] font-bold text-white">
                    {item.badge > 99 ? "99+" : item.badge}
                  </span>
                )}
              </NavLink>
            );
          })}

        </nav>

        {/* Bottom Note */}
        <div className="mt-4 rounded-xl bg-gray-50 p-3">
          <p className="text-xs leading-relaxed text-gray-500">
            Connect with professionals, share ideas and discover new opportunities.
          </p>
        </div>

      </div>

      <CreatePostModal
        open={showCreatePostModal}
        onClose={() => setShowCreatePostModal(false)}
      />

    </aside>
  );
}

export default Sidebar;
