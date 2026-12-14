import { useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from "lucide-react";
import { useAuth } from "../../context/authContextObject";
import brighterLogo from "../../assets/brighter-logo.png";

function AdminLogin() {
  const navigate = useNavigate();
  const { user, adminLogin } = useAuth();

  const [formData, setFormData] = useState({
    email: "",
    password: "",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  if (user?.role === "admin") {
    return <Navigate to="/admin/home" replace />;
  }

  const handleChange = (event) => {
    const { name, value } = event.target;
    setFormData((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    try {
      setError("");
      setLoading(true);
      await adminLogin(formData);
      navigate("/admin/home", { replace: true });
    } catch (err) {
      setError(
        err.response?.data?.message ||
          "Admin login failed. Please check your credentials."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-950 px-4 py-10">
      <div className="w-full max-w-md overflow-hidden rounded-2xl border border-slate-800 bg-white shadow-2xl">
        {/* Top Portal Header */}
        <div className="bg-gradient-to-r from-indigo-700 via-blue-700 to-slate-900 px-8 py-6 text-white">
          <div className="mb-3 flex items-center justify-between">
            <img
              src={brighterLogo}
              alt="Brighter"
              className="h-7 w-auto rounded bg-white/95 px-2 py-1 object-contain"
            />
            <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-3 py-1 text-[11px] font-semibold">
              <ShieldCheck size={13} />
              Admin Portal
            </span>
          </div>

          <h1 className="text-xl font-bold">Administrator Sign In</h1>
          <p className="mt-1 text-xs text-indigo-100">
            Restricted access for authorized platform administrators only.
          </p>
        </div>

        {/* Form Body */}
        <div className="p-8">
          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-red-600">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Admin Email
              </label>
              <div className="flex items-center gap-2.5 rounded-xl border border-gray-300 px-3.5 py-2.5 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100">
                <Mail size={17} className="shrink-0 text-gray-400" />
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  placeholder="admin@brighter.com"
                  required
                  className="w-full bg-transparent text-sm text-gray-800 outline-none"
                />
              </div>
            </div>

            <div>
              <label className="mb-2 block text-sm font-semibold text-gray-700">
                Password
              </label>
              <div className="flex items-center gap-2.5 rounded-xl border border-gray-300 px-3.5 py-2.5 focus-within:border-indigo-500 focus-within:ring-2 focus-within:ring-indigo-100">
                <Lock size={17} className="shrink-0 text-gray-400" />
                <input
                  type={showPassword ? "text" : "password"}
                  name="password"
                  value={formData.password}
                  onChange={handleChange}
                  placeholder="Enter admin password"
                  required
                  className="w-full bg-transparent text-sm text-gray-800 outline-none"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? "Hide password" : "Show password"}
                  className="text-gray-400 hover:text-gray-600"
                >
                  {showPassword ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            >
              <ShieldCheck size={17} />
              {loading ? "Verifying Admin..." : "Sign In to Admin Dashboard"}
            </button>
          </form>

          <div className="mt-6 border-t border-gray-100 pt-4 text-center">
            <Link
              to="/login"
              className="text-xs font-semibold text-gray-500 transition hover:text-indigo-600"
            >
              Not an admin? Return to Member Login
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default AdminLogin;
