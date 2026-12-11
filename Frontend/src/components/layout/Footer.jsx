import { useState } from "react";
import { Link } from "react-router-dom";
import toast from "react-hot-toast";

import brighterLogo from "../../assets/brighter-logo.png";

function Footer({ isAdmin = false }) {
  const [email, setEmail] = useState("");

  const handleSubscribe = (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    toast.success("Subscribed to Brighter updates!");
    setEmail("");
  };

  return (
    <footer className="w-full border-t border-slate-200 bg-white px-6 pt-12 text-sm text-slate-500 md:px-16 lg:px-24 xl:px-32">
      <div className="mx-auto grid max-w-7xl grid-cols-1 gap-14 sm:grid-cols-2 lg:grid-cols-3">
        <div className="sm:col-span-2 lg:col-span-1">
          <Link
            to={isAdmin ? "/admin/landing" : "/"}
            className="inline-flex items-center"
          >
            <img
              src={brighterLogo}
              alt="Brighter"
              className="h-9 w-auto object-contain"
            />
          </Link>
          <p className="mt-6 text-sm/7">
            Brighter is your professional networking and career platform to
            connect with talent, discover jobs, and build standout resumes.
          </p>
        </div>

        <div className="flex flex-col lg:items-center lg:justify-center">
          <div className="flex flex-col space-y-2.5 text-sm">
            <h2 className="mb-4 font-semibold text-gray-800">
              {isAdmin ? "Admin Portal" : "Platform"}
            </h2>
            {isAdmin ? (
              <>
                <Link
                  className="transition hover:text-slate-700"
                  to="/admin/landing"
                >
                  Admin Landing
                </Link>
                <Link
                  className="transition hover:text-slate-700"
                  to="/admin/home"
                >
                  Live Analytics
                </Link>
                <Link
                  className="transition hover:text-slate-700"
                  to="/admin"
                >
                  Admin Dashboard
                </Link>
                <Link className="transition hover:text-slate-700" to="/jobs">
                  Jobs
                </Link>
              </>
            ) : (
              <>
                <Link className="transition hover:text-slate-700" to="/feed">
                  Feed
                </Link>
                <Link className="transition hover:text-slate-700" to="/jobs">
                  Jobs
                  <span className="ml-2 rounded-md bg-indigo-600 px-2 py-0.5 text-xs text-white">
                    We&apos;re hiring!
                  </span>
                </Link>
                <Link className="transition hover:text-slate-700" to="/network">
                  My Network
                </Link>
                <Link
                  className="transition hover:text-slate-700"
                  to="/resume-builder"
                >
                  Resume Builder
                </Link>
              </>
            )}
          </div>
        </div>

        <div>
          <h2 className="mb-4 font-semibold text-gray-800">
            Subscribe to our newsletter
          </h2>
          <div className="max-w-sm space-y-5 text-sm">
            <p>
              The latest job openings, career tips, and platform updates, sent
              to your inbox weekly.
            </p>
            <form
              onSubmit={handleSubscribe}
              className="flex items-center justify-center gap-2 rounded-md bg-indigo-50 p-2"
            >
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Enter your email"
                className="w-full max-w-64 rounded bg-white px-2.5 py-2 outline-none ring-indigo-600 focus:ring-2"
              />
              <button
                type="submit"
                className="cursor-pointer rounded bg-indigo-600 px-4 py-2 font-medium text-white transition hover:bg-indigo-700"
              >
                Subscribe
              </button>
            </form>
          </div>
        </div>
      </div>

      <p className="mx-auto mt-8 max-w-7xl border-t border-slate-200 py-5 text-center text-xs text-slate-500">
        Copyright 2026 © <Link to="/" className="font-medium text-slate-700 hover:text-indigo-600">Brighter</Link>. All Rights Reserved.
      </p>
    </footer>
  );
}

export default Footer;
