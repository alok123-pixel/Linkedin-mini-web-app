
import { useState } from "react";
import {
  Menu,
  X,
  Bell,
  UserRound,
  BriefcaseBusiness,
  Users,
  House,
} from "lucide-react";
import { Link, NavLink } from "react-router-dom";

const Navbar = () => {
  const [menuOpen, setMenuOpen] = useState(false);

  const navLinks = [
    { name: "Feed", path: "/candidate/dashboard", icon: House },
    { name: "Jobs", path: "/candidate/jobs", icon: BriefcaseBusiness },
    { name: "My Network", path: "/candidate/network", icon: Users },
  ];

  return (
    <header className="relative z-50 flex items-center justify-between px-6 py-3 md:py-4 shadow max-w-5xl rounded-full mx-auto w-full bg-white">

      {/* Logo */}
      <Link to="/candidate/dashboard" className="text-2xl font-bold text-indigo-600">
        Connect<span className="text-gray-900">Pro.</span>
      </Link>

      {/* Navigation */}
      <nav
        className={`${
          menuOpen
            ? "max-md:w-full"
            : "max-md:w-0"
        } max-md:absolute max-md:top-0 max-md:left-0 max-md:overflow-hidden max-md:h-screen max-md:rounded-2xl transition-[width] duration-300 bg-white/95 backdrop-blur flex flex-col md:flex-row items-center justify-center gap-8 text-gray-700 text-sm font-medium`}
      >
        {navLinks.map((link) => (
          <NavLink
            key={link.name}
            to={link.path}
            onClick={() => setMenuOpen(false)}
            className={({ isActive }) =>
              `hover:text-indigo-600 transition ${
                isActive ? "text-indigo-600" : ""
              }`
            }
          >
            {link.name}
          </NavLink>
        ))}

        <button
          onClick={() => setMenuOpen(false)}
          className="md:hidden text-gray-600"
        >
          <X size={24} />
        </button>
      </nav>

      {/* Right Actions */}
      <div className="flex items-center space-x-4">

        {/* Notifications */}
        <button className="size-9 flex items-center justify-center hover:bg-gray-100 transition border border-slate-300 rounded-md">
          <Bell size={17} className="text-gray-700" />
        </button>

        {/* Profile */}
        <Link
          to="/candidate/profile"
          className="hidden md:flex size-9 items-center justify-center bg-indigo-50 text-indigo-600 rounded-full hover:bg-indigo-100 transition"
        >
          <UserRound size={19} />
        </Link>

        {/* Mobile Menu */}
        <button
          onClick={() => setMenuOpen(true)}
          className="md:hidden text-gray-600"
        >
          <Menu size={24} />
        </button>
      </div>
    </header>
  );
};

export default Navbar;
