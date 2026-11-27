
import { useState } from "react";
import {
  BriefcaseBusiness,
  UserRound,
  Eye,
  EyeOff,
  Mail,
  Lock,
  User,
  Building2,
  ArrowRight,
  CheckCircle2,
} from "lucide-react";

function Auth() {
  const [isLogin, setIsLogin] = useState(true);
  const [role, setRole] = useState("candidate");
  const [showPassword, setShowPassword] = useState(false);
  const [isAnimating, setIsAnimating] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    companyName: "",
    email: "",
    password: "",
    confirmPassword: "",
  });

  // Smoothly switch between Login and Registration
  const switchMode = (loginMode) => {
    if (loginMode === isLogin || isAnimating) return;

    setIsAnimating(true);

    setTimeout(() => {
      setIsLogin(loginMode);
      setIsAnimating(false);
    }, 180);
  };

  // Handle input changes
  const handleChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value,
    });
  };

  // Handle form submission
  const handleSubmit = (e) => {
    e.preventDefault();

    if (!isLogin && formData.password !== formData.confirmPassword) {
      alert("Passwords do not match");
      return;
    }

    console.log({
      ...formData,
      role: isLogin ? undefined : role,
    });
  };

  const inputClass =
    "w-full rounded-xl border border-slate-200 bg-slate-50/70 py-3.5 pl-11 pr-4 text-sm text-slate-800 outline-none transition-all duration-200 placeholder:text-slate-400 focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-100";

  return (
    <div className="min-h-screen bg-[#f5f7fc] flex items-center justify-center p-4 sm:p-8">

      <div className="w-full max-w-6xl min-h-[650px] overflow-hidden rounded-3xl bg-white shadow-[0_20px_70px_rgba(15,23,42,0.10)] grid lg:grid-cols-2">

        {/* LEFT PANEL */}
        <div className="relative hidden lg:flex flex-col justify-between overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-700 to-indigo-950 p-12 text-white">

          <div className="absolute -right-24 -top-24 h-80 w-80 rounded-full border border-white/10" />
          <div className="absolute -right-12 -top-12 h-56 w-56 rounded-full border border-white/10" />
          <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-indigo-500/20 blur-2xl" />

          <div className="relative z-10">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-white text-indigo-700">
                <BriefcaseBusiness size={23} />
              </div>

              <span className="text-2xl font-bold tracking-tight">
                ConnectPro
              </span>
            </div>
          </div>

          <div className="relative z-10 max-w-md">
            <div className="mb-8 flex h-16 w-16 items-center justify-center rounded-2xl border border-white/20 bg-white/10 backdrop-blur">
              <UserRound size={32} />
            </div>

            <h1 className="text-4xl font-bold leading-tight tracking-tight">
              Your next opportunity starts with a connection.
            </h1>

            <p className="mt-6 text-base leading-7 text-indigo-100">
              Build meaningful professional relationships, discover
              opportunities and take your career to the next level.
            </p>

            <div className="mt-9 space-y-4">
              {[
                "Connect with professionals",
                "Discover career opportunities",
                "Build your professional identity",
              ].map((item) => (
                <div
                  key={item}
                  className="flex items-center gap-3 text-sm text-indigo-100"
                >
                  <CheckCircle2 size={19} className="text-indigo-200" />
                  {item}
                </div>
              ))}
            </div>
          </div>

          <p className="relative z-10 text-xs text-indigo-200">
            © 2026 ConnectPro. All rights reserved.
          </p>
        </div>

        {/* RIGHT PANEL */}
        <div className="flex items-center justify-center px-6 py-10 sm:px-12 lg:px-14">

          <div className="w-full max-w-md">

            {/* MOBILE LOGO */}
            <div className="mb-8 flex items-center gap-2 lg:hidden">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-indigo-600 text-white">
                <BriefcaseBusiness size={21} />
              </div>

              <span className="text-xl font-bold text-slate-900">
                ConnectPro
              </span>
            </div>

            {/* HEADING */}
            <div className="mb-8">
              <p className="mb-2 text-xs font-bold uppercase tracking-[2px] text-indigo-600">
                {isLogin ? "Welcome back" : "Get started today"}
              </p>

              <h2 className="text-3xl font-bold tracking-tight text-slate-900">
                {isLogin
                  ? "Sign in to your account"
                  : "Create your account"}
              </h2>

              <p className="mt-3 text-sm leading-6 text-slate-500">
                {isLogin
                  ? "Enter your details to continue your professional journey."
                  : "Join our community and start building connections."}
              </p>
            </div>

            {/* ANIMATED TABS */}
            <div className="relative mb-7 grid grid-cols-2 rounded-xl bg-slate-100 p-1.5">

              {/* Sliding white background */}
              <div
                className={`absolute bottom-1.5 top-1.5 w-[calc(50%-6px)] rounded-lg bg-white shadow-[0_2px_12px_rgba(79,70,229,0.16)] transition-all duration-300 ease-in-out ${
                  isLogin ? "left-1.5" : "left-[calc(50%+0px)]"
                }`}
              />

              <button
                type="button"
                onClick={() => switchMode(true)}
                className={`relative z-10 rounded-lg py-3 text-sm font-semibold transition-colors duration-300 ${
                  isLogin ? "text-indigo-600" : "text-slate-500"
                }`}
              >
                Login
              </button>

              <button
                type="button"
                onClick={() => switchMode(false)}
                className={`relative z-10 rounded-lg py-3 text-sm font-semibold transition-colors duration-300 ${
                  !isLogin ? "text-indigo-600" : "text-slate-500"
                }`}
              >
                Create Account
              </button>
            </div>

            {/* FORM */}
            <form
              onSubmit={handleSubmit}
              className={`space-y-5 transition-all duration-300 ease-in-out ${
                isAnimating
                  ? "translate-y-2 opacity-0 blur-[2px]"
                  : "translate-y-0 opacity-100 blur-0"
              }`}
            >

              {/* ROLE SELECTION */}
              {!isLogin && (
                <div>
                  <label className="mb-3 block text-sm font-semibold text-slate-700">
                    Select account type
                  </label>

                  <div className="grid grid-cols-2 gap-3">

                    <button
                      type="button"
                      onClick={() => setRole("candidate")}
                      className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all duration-200 ${
                        role === "candidate"
                          ? "border-indigo-600 bg-indigo-50 ring-2 ring-indigo-100"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                          role === "candidate"
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <UserRound size={21} />
                      </div>

                      <div>
                        <p className="text-sm font-bold text-slate-800">
                          Candidate
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Find jobs
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setRole("company")}
                      className={`flex items-center gap-3 rounded-xl border p-4 text-left transition-all duration-200 ${
                        role === "company"
                          ? "border-indigo-600 bg-indigo-50 ring-2 ring-indigo-100"
                          : "border-slate-200 hover:border-slate-300"
                      }`}
                    >
                      <div
                        className={`flex h-10 w-10 items-center justify-center rounded-lg ${
                          role === "company"
                            ? "bg-indigo-600 text-white"
                            : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        <Building2 size={21} />
                      </div>

                      <div>
                        <p className="text-sm font-bold text-slate-800">
                          Company
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          Hire talent
                        </p>
                      </div>
                    </button>

                  </div>
                </div>
              )}

              {/* FULL NAME */}
              {!isLogin && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Full name
                  </label>

                  <div className="relative">
                    <User
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                      size={18}
                    />

                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="John Doe"
                      required
                      className={inputClass}
                    />
                  </div>
                </div>
              )}

              {/* COMPANY NAME */}
              {!isLogin && role === "company" && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Company name
                  </label>

                  <div className="relative">
                    <Building2
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                      size={18}
                    />

                    <input
                      type="text"
                      name="companyName"
                      value={formData.companyName}
                      onChange={handleChange}
                      placeholder="Your company name"
                      required
                      className={inputClass}
                    />
                  </div>
                </div>
              )}

              {/* EMAIL */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Email address
                </label>

                <div className="relative">
                  <Mail
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    size={18}
                  />

                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleChange}
                    placeholder="name@example.com"
                    required
                    className={inputClass}
                  />
                </div>
              </div>

              {/* PASSWORD */}
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Password
                </label>

                <div className="relative">
                  <Lock
                    className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                    size={18}
                  />

                  <input
                    type={showPassword ? "text" : "password"}
                    name="password"
                    value={formData.password}
                    onChange={handleChange}
                    placeholder="Enter your password"
                    required
                    className={`${inputClass} pr-12`}
                  />

                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 transition hover:text-indigo-600"
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff size={19} />
                    ) : (
                      <Eye size={19} />
                    )}
                  </button>
                </div>
              </div>

              {/* CONFIRM PASSWORD */}
              {!isLogin && (
                <div>
                  <label className="mb-2 block text-sm font-semibold text-slate-700">
                    Confirm password
                  </label>

                  <div className="relative">
                    <Lock
                      className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400"
                      size={18}
                    />

                    <input
                      type="password"
                      name="confirmPassword"
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      placeholder="Re-enter your password"
                      required
                      className={inputClass}
                    />
                  </div>
                </div>
              )}

              {/* FORGOT PASSWORD */}
              {isLogin && (
                <div className="flex justify-end">
                  <button
                    type="button"
                    className="text-sm font-semibold text-indigo-600 transition hover:text-indigo-700"
                  >
                    Forgot password?
                  </button>
                </div>
              )}

              {/* SUBMIT BUTTON */}
              <button
                type="submit"
                className="group flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3.5 font-semibold text-white shadow-lg shadow-indigo-600/20 transition-all duration-200 hover:bg-indigo-700 hover:shadow-xl active:scale-[0.99]"
              >
                {isLogin ? "Sign in" : "Create account"}

                <ArrowRight
                  size={18}
                  className="transition-transform duration-200 group-hover:translate-x-1"
                />
              </button>

            </form>

            {/* BOTTOM SWITCH */}
            <div className="mt-7 text-center text-sm text-slate-500">
              {isLogin
                ? "Don't have an account?"
                : "Already have an account?"}

              <button
                type="button"
                onClick={() => switchMode(!isLogin)}
                className="ml-1.5 font-bold text-indigo-600 transition hover:text-indigo-700"
              >
                {isLogin ? "Sign up" : "Sign in"}
              </button>
            </div>

            <p className="mt-8 text-center text-xs leading-5 text-slate-400">
              By continuing, you agree to our Terms of Service and Privacy
              Policy.
            </p>

          </div>
        </div>
      </div>
    </div>
  );
}

export default Auth;
