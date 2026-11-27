
import { NavLink } from "react-router-dom";
import {
  House,
  UserRound,
  Users,
  BriefcaseBusiness,
  FileText,
  Bookmark,
  ClipboardList,
  Building2,
  PlusCircle,
  LayoutDashboard,
  ShieldCheck,
  FileStack,
  ScrollText,
  LogOut,
} from "lucide-react";

// Navigation links for each role
const navigation = {
  candidate: [
    { name: "Feed", path: "/candidate/dashboard", icon: House },
    { name: "My Network", path: "/candidate/network", icon: Users },
    { name: "Jobs", path: "/candidate/jobs", icon: BriefcaseBusiness },
    { name: "My Applications", path: "/candidate/applications", icon: ClipboardList },
    { name: "Resume Builder", path: "/candidate/resume", icon: FileText },
    { name: "Saved Posts", path: "/candidate/saved-posts", icon: Bookmark },
  ],

  company: [
    { name: "Dashboard", path: "/company/dashboard", icon: LayoutDashboard },
    { name: "Company Profile", path: "/company/profile", icon: Building2 },
    { name: "Manage Jobs", path: "/company/jobs", icon: BriefcaseBusiness },
    { name: "Create Job", path: "/company/jobs/create", icon: PlusCircle },
    { name: "Applications", path: "/company/applications", icon: ClipboardList },
  ],

  admin: [
    { name: "Dashboard", path: "/admin/dashboard", icon: LayoutDashboard },
    { name: "Candidates", path: "/admin/candidates", icon: Users },
    { name: "Companies", path: "/admin/companies", icon: Building2 },
    { name: "Manage Posts", path: "/admin/posts", icon: FileText },
    { name: "Manage Jobs", path: "/admin/jobs", icon: BriefcaseBusiness },
    { name: "Resume Templates", path: "/admin/resume-templates", icon: FileStack },
    { name: "Audit Logs", path: "/admin/audit-logs", icon: ScrollText },
  ],
};

const Sidebar = ({ role = "candidate", user, onLogout }) => {
  const links = navigation[role] || navigation.candidate;

  const displayName =
    user?.name ||
    user?.fullName ||
    (role === "company" ? "Your Company" : "Your Name");

  const subtitle = {
    candidate: "Candidate",
    company: "Company Account",
    admin: "Administrator",
  }[role] || "Candidate";

  return (
    <aside className="w-full bg-white rounded-2xl border border-gray-100 p-5 shadow-sm">

      {/* Profile Summary */}
      <div className="flex flex-col items-center text-center pb-5 border-b border-gray-100">

        <div className="w-16 h-16 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 mb-3">
          {role === "company" ? (
            <Building2 size={30} />
          ) : role === "admin" ? (
            <ShieldCheck size={30} />
          ) : (
            <UserRound size={30} />
          )}
        </div>

        <h2 className="font-semibold text-gray-900">
          {displayName}
        </h2>

        <p className="text-sm text-gray-500 mt-1">
          {subtitle}
        </p>

        {role !== "admin" && (
          <NavLink
            to={`/${role}/profile`}
            className="text-sm font-medium text-indigo-600 hover:text-indigo-700 mt-3"
          >
            View Profile
          </NavLink>
        )}
      </div>

      {/* Navigation */}
      <nav className="mt-5 space-y-1">

        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wider px-3 mb-3">
          Menu
        </p>

        {links.map(({ name, path, icon: Icon }) => (
          <NavLink
            key={path}
            to={path}
            end
            className={({ isActive }) =>
              `flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium transition ${
                isActive
                  ? "bg-indigo-50 text-indigo-600"
                  : "text-gray-600 hover:bg-gray-50 hover:text-indigo-600"
              }`
            }
          >
            <Icon size={19} />
            <span>{name}</span>
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="border-t border-gray-100 mt-5 pt-4">
        <button
          onClick={onLogout}
          className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 transition"
        >
          <LogOut size={19} />
          Logout
        </button>
      </div>

    </aside>
  );
};

export default Sidebar;
