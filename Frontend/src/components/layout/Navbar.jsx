
import { useState } from "react";
import {
  Menu,
  X,
  Bell,
  UserRound,
  Search,
  LogOut,
  House,
  BriefcaseBusiness,
  Users,
  FileText,
} from "lucide-react";
import { Link, NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../../context/AuthContext";
import brighterLogo from "../../assets/brighter-logo.png";
import Landing from "../../pages/Landing";

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    try {
      await logout();
      navigate("/login");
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
    { name: "Home", path: "/feed", icon: House },
    { name: "Network", path: "/network", icon: Users },
    { name: "Jobs", path: "/jobs", icon: BriefcaseBusiness },
    ...(user?.role === "candidate"
      ? [{ name: "Resume", path: "/resume-builder", icon: FileText }]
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
          <Link to="/" className="flex shrink-0 items-center">
            <img
              src={brighterLogo}
              alt="Brighter"
              className="h-8 w-auto object-contain"
            />
          </Link>

          {/* Desktop Search */}
          <div className="hidden w-52 items-center gap-2.5 rounded-lg bg-gray-100 px-3.5 py-2 lg:flex xl:w-60">
            <Search size={17} className="shrink-0 text-gray-500" />
            <input
              type="text"
              placeholder="Search professionals..."
              className="w-full bg-transparent text-sm text-gray-700 outline-none placeholder:text-gray-500"
            />
          </div>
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

          <button
            type="button"
            aria-label="Notifications"
            className="relative flex h-9 w-9 items-center justify-center rounded-full text-gray-600 transition hover:bg-gray-100"
          >
            <Bell size={19} />
          </button>

          <div className="hidden items-center gap-2.5 border-l border-gray-200 pl-3 sm:flex lg:pl-4">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-blue-100 font-semibold text-blue-600">
              {user?.name?.charAt(0)?.toUpperCase() || <UserRound size={19} />}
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

          <button
            onClick={handleLogout}
            className="hidden items-center gap-2 rounded-lg border border-gray-300 px-3.5 py-2 text-sm font-medium text-gray-700 transition hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-600 sm:flex"
          >
            <LogOut size={16} />
            Logout
          </button>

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
          <div className="mb-4 flex items-center gap-3 rounded-lg bg-gray-100 px-3 py-2.5">
            <Search size={18} className="text-gray-500" />
            <input
              type="text"
              placeholder="Search professionals..."
              className="w-full bg-transparent text-sm outline-none"
            />
          </div>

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

          <button
            onClick={handleLogout}
            className="mt-2 flex w-full items-center gap-3 rounded-lg px-3 py-3 text-sm font-medium text-indigo-600 hover:bg-indigo-50"
          >
            <LogOut size={19} />
            Logout
          </button>
        </div>
      )}
    </header>
  );
};

export default Navbar;
