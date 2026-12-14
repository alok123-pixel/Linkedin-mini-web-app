import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Menu, Sparkles, X, ChevronRight } from "lucide-react";

import brighterLogo from "../assets/brighter-logo.png";
import Footer from "../components/layout/Footer";
import { useAuth } from "../context/authContextObject";

function Landing() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { user } = useAuth();
  const navigate = useNavigate();

  if (user?.role === "admin") {
    return <Navigate to="/admin/landing" replace />;
  }

  return (
    <section className="flex min-h-screen flex-col items-center bg-white">
      {/* Top Navbar */}
      <nav className="flex w-full flex-col items-center">
        <div className="flex w-full max-w-7xl items-center justify-between p-4 md:px-10 md:py-4 lg:px-16">
          <Link to="/" className="flex shrink-0 items-center">
            <img
              src={brighterLogo}
              alt="Brighter"
              className="h-9 w-auto object-contain"
            />
          </Link>

          <div
            id="menu"
            className={`${
              mobileOpen ? "max-md:w-full" : "max-md:w-0"
            } flex items-center gap-8 text-sm max-md:fixed max-md:left-0 max-md:top-0 max-md:z-20 max-md:h-screen max-md:flex-col max-md:justify-center max-md:overflow-hidden max-md:bg-white/80 max-md:backdrop-blur max-md:transition-all max-md:duration-300`}
          >
            <Link
              to="/"
              onClick={() => setMobileOpen(false)}
              className="font-medium text-[#050040] hover:text-[#050040]/70"
            >
              Home
            </Link>
            <Link
              to="/feed"
              onClick={() => setMobileOpen(false)}
              className="font-medium text-[#050040] hover:text-[#050040]/70"
            >
              Feed
            </Link>
            <Link
              to="/network"
              onClick={() => setMobileOpen(false)}
              className="font-medium text-[#050040] hover:text-[#050040]/70"
            >
              Network
            </Link>
            <Link
              to="/jobs"
              onClick={() => setMobileOpen(false)}
              className="font-medium text-[#050040] hover:text-[#050040]/70"
            >
              Jobs
            </Link>
            <Link
              to="/resume-builder"
              onClick={() => setMobileOpen(false)}
              className="font-medium text-[#050040] hover:text-[#050040]/70"
            >
              Resume Builder
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen(false)}
              className="aspect-square rounded-md bg-zinc-900 p-2 font-medium text-white transition hover:bg-zinc-800 md:hidden"
              aria-label="Close menu"
            >
              <X className="size-6" />
            </button>
          </div>

          <div className="hidden items-center gap-4 md:flex">
            {user ? (
              <button
                type="button"
                onClick={() => navigate("/feed")}
                className="cursor-pointer rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 active:scale-95"
              >
                Go to Feed
              </button>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => navigate("/login")}
                  className="cursor-pointer rounded-md border border-indigo-600 px-4 py-2 text-sm font-medium text-slate-800 transition hover:bg-indigo-50/50 active:scale-95"
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => navigate("/register")}
                  className="cursor-pointer rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-700 active:scale-95"
                >
                  Get started
                </button>
              </>
            )}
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

      {/* Announcement Pill */}
      <Link
        to="/feed"
        className="mt-16 flex items-center gap-2 rounded-full bg-indigo-100 p-1 pr-3 text-sm sm:mt-20"
      >
        <span className="rounded-full bg-indigo-600 px-3 py-1 text-xs font-semibold text-white">
          NEW
        </span>
        <p className="flex items-center gap-1.5 text-indigo-600">
          <span className="text-sm font-medium">
            Smart networking, jobs &amp; resume builder
          </span>
          <ChevronRight className="size-4" />
        </p>
      </Link>

      {/* Hero Headline */}
      <h1 className="my-4 max-w-3xl px-4 text-center text-4xl font-semibold leading-tight text-slate-800 md:text-5xl">
        Accelerate your{" "}
        <span className="bg-gradient-to-r from-indigo-600 to-pink-400 bg-clip-text text-transparent">
          career
        </span>{" "}
        with meaningful connections
      </h1>

      <p className="max-w-md px-4 text-center text-base text-gray-600">
        Connect with professionals, discover opportunities, and build standout
        resumes effortlessly.
      </p>

      {/* CTA Buttons */}
      <div className="z-10 mt-6 flex flex-wrap items-center justify-center gap-4">
        <button
          type="button"
          onClick={() => navigate("/feed")}
          className="cursor-pointer rounded-md bg-indigo-600 px-6 py-3 text-sm font-medium text-white transition hover:bg-indigo-700 active:scale-95"
        >
          Get Started
        </button>

        <button
          type="button"
          onClick={() => navigate("/resume-builder")}
          className="flex cursor-pointer items-center gap-2 rounded-md border border-indigo-600 px-6 py-3 text-sm font-medium text-indigo-600 transition hover:bg-indigo-50/50 active:scale-95"
        >
          <Sparkles className="size-4" />
          Resume Builder
        </button>
      </div>

      {/* Hero Preview Image */}
      <div className="relative mt-12 w-full max-w-4xl px-4 pb-16">
        <div className="pointer-events-none absolute -top-20 left-1/2 z-0 h-full w-full -translate-x-1/2 bg-[#d7bef4] opacity-70 blur-[100px]" />
        <img
          className="relative z-10 w-full rounded-2xl border border-slate-200 object-cover object-top shadow-xl"
          src="https://assets.prebuiltui.com/components/hero-section/hero-dashImage2.png"
          alt="Brighter platform preview"
        />
      </div>

      <Footer />
    </section>
  );
}

export default Landing;
