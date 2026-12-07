import { useState } from "react";
import { Link } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Mail } from "lucide-react";
import api from "../../services/api";

function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [submittedMessage, setSubmittedMessage] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      setError("");
      setLoading(true);
      const response = await api.post("/auth/forgot-password", {
        email: email.trim(),
      });
      setSubmittedMessage(
        response.data?.message ||
          "If an account with that email exists, a password reset link has been sent."
      );
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Unable to send password reset email. Please try again."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl bg-white p-8 shadow-lg">
        <div className="mb-8 text-center">
          <h1 className="text-3xl font-bold text-blue-600">Brighter</h1>
          <p className="mt-2 text-gray-500">Reset your account password</p>
        </div>

        {submittedMessage ? (
          <div className="space-y-5 text-center">
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-emerald-100 text-emerald-600">
              <CheckCircle2 size={26} />
            </div>

            <div>
              <h2 className="text-xl font-semibold text-gray-800">
                Check your email
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-gray-600">
                {submittedMessage}
              </p>
              <p className="mt-2 text-xs text-gray-400">
                The reset link expires in 15 minutes. Check your spam folder if
                you don&apos;t see it right away.
              </p>
            </div>

            <div className="flex flex-col gap-2 pt-2">
              <button
                type="button"
                onClick={() => setSubmittedMessage("")}
                className="w-full rounded-lg border border-gray-200 py-2.5 text-sm font-semibold text-gray-700 transition hover:bg-gray-50"
              >
                Try a different email
              </button>

              <Link
                to="/login"
                className="w-full rounded-lg bg-blue-600 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-blue-700"
              >
                Back to Sign In
              </Link>
            </div>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <h2 className="text-2xl font-semibold text-gray-800">
                Forgot password?
              </h2>
              <p className="mt-1 text-sm text-gray-500">
                Enter your registered email and we&apos;ll send you a reset link.
              </p>
            </div>

            {error && (
              <div className="mb-4 rounded-lg bg-red-50 p-3 text-sm text-red-600">
                {error}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-medium text-gray-700">
                  Email address
                </label>
                <div className="flex items-center gap-2.5 rounded-lg border border-gray-300 px-3.5 py-2.5 focus-within:border-blue-500 focus-within:ring-2 focus-within:ring-blue-100">
                  <Mail size={17} className="shrink-0 text-gray-400" />
                  <input
                    type="email"
                    value={email}
                    onChange={(event) => setEmail(event.target.value)}
                    placeholder="Enter your registered email"
                    required
                    className="w-full bg-transparent text-sm outline-none"
                  />
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full rounded-lg bg-blue-600 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {loading ? "Sending reset link..." : "Send Reset Link"}
              </button>
            </form>

            <div className="mt-6 flex items-center justify-between text-sm text-gray-600">
              <Link
                to="/login"
                className="inline-flex items-center gap-1.5 font-semibold text-blue-600 hover:underline"
              >
                <ArrowLeft size={15} />
                Back to Sign In
              </Link>
              <Link
                to="/register"
                className="font-semibold text-gray-500 hover:text-blue-600 hover:underline"
              >
                Create account
              </Link>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default ForgotPassword;
