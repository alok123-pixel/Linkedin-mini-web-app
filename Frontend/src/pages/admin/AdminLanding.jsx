import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Activity,
  BadgeCheck,
  BriefcaseBusiness,
  ChevronRight,
  LayoutTemplate,
  Menu,
  ShieldCheck,
  Users,
  X,
} from "lucide-react";

import brighterLogo from "../../assets/brighter-logo.png";
import Footer from "../../components/layout/Footer";

const ADMIN_NAV_LINKS = [
  { label: "Home", to: "/admin/home" },
  { label: "Dashboard", to: "/admin" },
  { label: "Companies", to: "/admin?tab=companies" },
  { label: "Templates", to: "/admin?tab=templates" },
  { label: "Jobs", to: "/jobs" },
];

const ADMIN_HIGHLIGHTS = [
  {
    title: "Live Analytics",
    description:
      "Track real-time user signups, job trends, applications, and template usage with Day, Week, Month & Year filters.",
    icon: Activity,
    iconClass: "bg-blue-50 text-blue-600",
    to: "/admin/home",
  },
  {
    title: "Company Verification",
    description:
      "Review registered companies and toggle verified badges so only trusted employers publish jobs to candidates.",
    icon: BadgeCheck,
    iconClass: "bg-emerald-50 text-emerald-600",
    to: "/admin?tab=companies",
  },
  {
    title: "Resume Templates",
    description:
      "Create, toggle, and manage the official resume templates available to candidates in the Resume Builder.",
    icon: LayoutTemplate,
    iconClass: "bg-purple-50 text-purple-600",
    to: "/admin?tab=templates",
  },
  {
    title: "Users & Job Moderation",
    description:
      "Inspect user accounts, monitor job postings and applications, and keep a full audit trail of moderation actions.",
    icon: Users,
    iconClass: "bg-amber-50 text-amber-600",
    to: "/admin?tab=jobs",
  },
];

function AdminLanding() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  return (
    <section className="flex min-h-screen flex-col items-center bg-white">
      {/* Admin Landing Navbar */}
      <nav className="flex w-full flex-col items-center">
        <div className="flex w-full max-w-7xl items-center justify-between p-4 md:px-10 md:py-4 lg:px-16">
          <Link to="/admin/landing" className="flex shrink-0 items-center">
            <img
              src={brighterLogo}
              alt="Brighter Admin"
              className="h-9 w-auto object-contain"
            />
          </Link>

          <div
            id="admin-landing-menu"
            className={`${
              mobileOpen ? "max-md:w-full" : "max-md:w-0"
            } flex items-center gap-8 text-sm max-md:fixed max-md:left-0 max-md:top-0 max-md:z-20 max-md:h-screen max-md:flex-col max-md:justify-center max-md:overflow-hidden max-md:bg-white/90 max-md:backdrop-blur max-md:transition-all max-md:duration-300`}
          >
            {ADMIN_NAV_LINKS.map((item) => (
              <Link
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className="font-medium text-[#050040] hover:text-[#050040]/70"
              >
                {item.label}
              </Link>
            ))}

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="aspect-square rounded-md bg-zinc-900 p-2 font-medium text-white transition hover:bg-zinc-800 md:hidden"
              aria-label="Close menu"
            >
              <X className="size-6" />
            </button>
          </div>

          <div className="hidden items-center gap-3 md:flex">
            <button
              type="button"
              onClick={() => navigate("/admin/home")}
              className="cursor-pointer rounded-md border border-indigo-600 px-4 py-2 text-sm font-medium text-slate-800 transition hover:bg-indigo-50/50 active:scale-95"
            >
              Live Analytics
            </button>
            <button
              type="button"
              onClick={() => navigate("/admin")}
              className="cursor-pointer rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 active:scale-95"
            >
              Admin Dashboard
            </button>
          </div>

          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="aspect-square rounded-md bg-zinc-900 p-2 font-medium text-white transition hover:bg-zinc-800 md:hidden"
            aria-label="Open menu"
          >
            <Menu className="size-6" />
          </button>
        </div>

        <div className="w-full border-b border-slate-200" />
      </nav>

      {/* Admin Announcement Pill */}
      <Link
        to="/admin/home"
        className="mt-16 flex items-center gap-2 rounded-full bg-indigo-100 p-1 pr-3 text-sm sm:mt-20"
      >
        <span className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white">
          ADMIN
        </span>
        <p className="flex items-center gap-1.5 text-indigo-600">
          <span className="text-sm font-medium">
            Live analytics, company verification &amp; moderation controls
          </span>
          <ChevronRight className="size-4" />
        </p>
      </Link>

      {/* Hero Headline */}
      <h1 className="my-4 max-w-3xl px-4 text-center text-4xl font-semibold leading-tight text-slate-800 md:text-5xl">
        Manage{" "}
        <span className="bg-gradient-to-r from-indigo-600 to-blue-500 bg-clip-text text-transparent">
          Brighter
        </span>{" "}
        with real-time platform governance
      </h1>

      <p className="max-w-lg px-4 text-center text-base text-gray-600">
        Monitor live platform activity, verify employers, curate candidate
        resume templates, and oversee jobs and users from one admin workspace.
      </p>

      {/* CTA Buttons */}
      <div className="z-10 mt-6 flex flex-wrap items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => navigate("/admin/home")}
          className="flex cursor-pointer items-center gap-2 rounded-md bg-indigo-600 px-6 py-3 text-sm font-medium text-white transition hover:bg-indigo-700 active:scale-95"
        >
          <Activity className="size-4" />
          Go to Live Analytics
        </button>

        <button
          type="button"
          onClick={() => navigate("/admin")}
          className="flex cursor-pointer items-center gap-2 rounded-md border border-indigo-600 px-6 py-3 text-sm font-medium text-indigo-600 transition hover:bg-indigo-50/50 active:scale-95"
        >
          <ShieldCheck className="size-4" />
          Open Admin Dashboard
        </button>
      </div>

      {/* Admin Control Modules Showcase */}
      <div className="relative mt-12 w-full max-w-5xl px-4 pb-16">
        <div className="pointer-events-none absolute -top-12 left-1/2 z-0 h-full w-full -translate-x-1/2 bg-[#d7bef4] opacity-55 blur-[100px]" />

        <div className="relative z-10 rounded-2xl border border-slate-200 bg-white/95 p-6 shadow-xl backdrop-blur sm:p-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <ShieldCheck size={20} />
              </div>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Admin Command Center
                </h2>
                <p className="text-xs text-slate-500">
                  Quick access to core governance and analytics modules
                </p>
              </div>
            </div>

            <Link
              to="/jobs"
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <BriefcaseBusiness size={14} />
              View Job Listings
            </Link>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            {ADMIN_HIGHLIGHTS.map((card) => {
              const Icon = card.icon;
              return (
                <Link
                  key={card.title}
                  to={card.to}
                  className="group rounded-xl border border-slate-200 bg-white p-5 transition hover:border-indigo-300 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span
                      className={`flex h-10 w-10 items-center justify-center rounded-xl ${card.iconClass}`}
                    >
                      <Icon size={19} />
                    </span>
                    <ChevronRight
                      size={16}
                      className="text-slate-400 transition group-hover:translate-x-0.5 group-hover:text-indigo-600"
                    />
                  </div>
                  <h3 className="mt-4 text-sm font-bold text-slate-900">
                    {card.title}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
                    {card.description}
                  </p>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      <Footer isAdmin />
    </section>
  );
}

export default AdminLanding;
