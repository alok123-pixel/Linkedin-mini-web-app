
import { useState } from "react";
import {
  Menu,
  X,
  UserRound,
  LogOut,
  House,
  BriefcaseBusiness,
  Users,
  FileText,
  ShieldCheck,
} from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/authContextObject";
import brighterLogo from "../../assets/brighter-logo.png";
import NotificationBell from "../notifications/NotificationBell";
import NavbarSearch from "../search/NavbarSearch";
import UserAvatar from "../common/UserAvatar";

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    const isAdmin = user?.role === "admin";
    try {
      await logout();
      navigate(isAdmin ? "/admin/login" : "/login");
    } catch (error) {
      console.error("Logout failed:", error);
    }
  };

  const profilePath =
    user?.role === "candidate"
      ? "/candidate/profile"
      : user?.role === "company"
        ? "/company/profile"
        : null;

  const navLinks = [
    {
      name: "Home",
      path: user?.role === "admin" ? "/admin/home" : "/feed",
      icon: House,
    },
    ...(user?.role !== "admin"
      ? [{ name: "Network", path: "/network", icon: Users }]
      : []),
    { name: "Jobs", path: "/jobs", icon: BriefcaseBusiness },
    ...(user?.role === "candidate"
      ? [{ name: "Resume", path: "/resume-builder", icon: FileText }]
      : []),
    ...(user?.role === "admin"
      ? [{ name: "Admin", path: "/admin", icon: ShieldCheck }]
      : []),
    ...(profilePath
      ? [{ name: "Profile", path: profilePath, icon: UserRound }]
      : []),
  ];

  return (
    <header className="sticky top-0 z-50 w-full border-b border-gray-200 bg-white">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:gap-6">

        {/* Left: Logo + Search */}
        <div className="flex shrink-0 items-center gap-6 lg:gap-8 xl:gap-10">
          <Link
            to={user?.role === "admin" ? "/admin/landing" : "/"}
            className="flex shrink-0 items-center"
          >
            <img
              src={brighterLogo}
              alt="Brighter"
              className="h-8 w-auto object-contain"
            />
          </Link>

          {/* Desktop Search */}
          <NavbarSearch variant="desktop" />
        </div>

        {/* Desktop Navigation */}
        <nav className="hidden items-center gap-5 md:flex lg:gap-6 xl:gap-8">
          {navLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-2 whitespace-nowrap text-sm font-medium transition ${
                  isActive
                    ? "text-blue-600"
                    : "text-gray-600 hover:text-blue-600"
                }`
              }
            >
              <link.icon size={18} />
              {link.name}
            </NavLink>
          ))}
        </nav>

        {/* Right Actions */}
        <div className="flex shrink-0 items-center gap-3 lg:gap-4">

          <NotificationBell />

          {profilePath ? (
            <Link
              to={profilePath}
              className="flex items-center gap-2.5 sm:border-l sm:border-gray-200 sm:pl-3 lg:pl-4"
              title="View profile"
            >
              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 font-semibold text-blue-600 ring-1 ring-gray-200">
                <UserAvatar
                  src={user?.profileImage}
                  name={user?.name}
                  role={user?.role}
                  fallbackIconSize={19}
                />
              </div>

              <div className="hidden xl:block">
                <p className="max-w-28 truncate text-sm font-semibold text-gray-800">
                  {user?.name || "User"}
                </p>
                <p className="text-xs capitalize text-gray-500">
                  {user?.role || "Member"}
                </p>
              </div>
            </Link>
          ) : (
            <div className="hidden items-center gap-2.5 border-l border-gray-200 pl-3 sm:flex lg:pl-4">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center overflow-hidden rounded-full bg-blue-100 font-semibold text-blue-600 ring-1 ring-gray-200">
                <UserAvatar
                  src={user?.profileImage}
                  name={user?.name}
                  role={user?.role}
                  fallbackIconSize={19}
                />
              </div>

              <div className="hidden xl:block">
                <p className="max-w-28 truncate text-sm font-semibold text-gray-800">
                  {user?.name || "User"}
                </p>
                <p className="text-xs capitalize text-gray-500">
                  {user?.role || "Member"}
                </p>
              </div>
            </div>
          )}

          <div className="logout-beam hidden rounded-lg bg-gray-300 transition hover:bg-indigo-200 sm:flex">
            <button
              type="button"
              onClick={handleLogout}
              className="flex items-center gap-2 rounded-[6.5px] bg-white px-3.5 py-2 text-sm font-medium text-gray-700 transition hover:bg-indigo-50 hover:text-indigo-600"
            >
              <LogOut size={16} />
              Logout
            </button>
          </div>

          {/* Mobile Menu Button */}
          <button
            onClick={() => setMenuOpen((previous) => !previous)}
            className="rounded-lg p-2 text-gray-600 hover:bg-gray-100 md:hidden"
            aria-label="Toggle navigation"
          >
            {menuOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation */}
      {menuOpen && (
        <div className="border-t border-gray-100 bg-white p-4 shadow-lg md:hidden">
          <NavbarSearch
            variant="mobile"
            onNavigate={() => setMenuOpen(false)}
          />

          {navLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              onClick={() => setMenuOpen(false)}
              className="flex items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-gray-700 hover:bg-blue-50 hover:text-blue-600"
            >
              <link.icon size={19} />
              {link.name}
            </NavLink>
          ))}

          <div className="logout-beam mt-2 rounded-lg bg-indigo-200">
            <button
              type="button"
              onClick={handleLogout}
              className="flex w-full items-center gap-3 rounded-[6.5px] bg-white px-3 py-3 text-sm font-medium text-indigo-600 transition hover:bg-indigo-50"
            >
              <LogOut size={19} />
              Logout
            </button>
          </div>
        </div>
      )}
    </header>
  );
};

export default Navbar;
