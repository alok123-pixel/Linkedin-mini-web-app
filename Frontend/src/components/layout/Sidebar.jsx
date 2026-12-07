
import { NavLink } from "react-router-dom";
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
} from "lucide-react";

import { useAuth } from "../../context/AuthContext";
import { useNotifications } from "../../context/notificationContextObject";

function Sidebar() {
  const { user } = useAuth();
  const { unreadCount } = useNotifications() || {};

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
    {
      name: "Saved Posts",
      path: "/saved-posts",
      icon: Bookmark,
    },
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

  const userInitial = user?.name?.charAt(0)?.toUpperCase() || "U";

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
          <div className="-mt-11 relative mx-auto flex h-20 w-20 items-center justify-center rounded-full border-4 border-white bg-blue-100 text-2xl font-bold text-blue-700 shadow-sm">
            {userInitial}
          </div>

          <h2 className="mt-3 text-base font-bold text-gray-900">
            {user?.name || "Your Name"}
          </h2>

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

        </div>
      </div>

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

    </aside>
  );
}

export default Sidebar;
