import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Compass, Home } from "lucide-react";

import { useAuth } from "../context/authContextObject";

function NotFound() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const homePath = user
    ? user.role === "admin"
      ? "/admin/landing"
      : "/feed"
    : "/";
  const homeLabel = user
    ? user.role === "admin"
      ? "Admin Landing"
      : "Back to Feed"
    : "Back to Home";

  return (
    <div className="flex min-h-screen items-center justify-center bg-[#f3f5f8] px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-gray-200 bg-white p-8 text-center shadow-sm sm:p-10">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <Compass size={28} />
        </div>

        <p className="mt-5 text-xs font-bold tracking-widest text-blue-600 uppercase">
          404 • Page Not Found
        </p>
        <h1 className="mt-2 text-2xl font-bold text-gray-900">
          We couldn&apos;t find that page
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-gray-500">
          The link you opened may have moved, expired, or doesn&apos;t exist.
        </p>

        <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="inline-flex items-center gap-2 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
          >
            <ArrowLeft size={15} />
            Go Back
          </button>

          <Link
            to={homePath}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
          >
            <Home size={15} />
            {homeLabel}
          </Link>
        </div>
      </div>
    </div>
  );
}

export default NotFound;
