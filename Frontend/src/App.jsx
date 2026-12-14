import { lazy, Suspense } from "react";
import { Routes, Route } from "react-router-dom";
import { Toaster } from "react-hot-toast";

import ProtectedRoute from "./routes/ProtectedRoutes";
import MainLayout from "./components/layout/MainLayout";
import { AppPageSkeleton } from "./components/common/PageSkeleton";

const Landing = lazy(() => import("./pages/Landing"));
const Login = lazy(() => import("./pages/auth/Login"));
const AdminLogin = lazy(() => import("./pages/admin/AdminLogin"));
const Register = lazy(() => import("./pages/auth/register"));
const ForgotPassword = lazy(() => import("./pages/auth/ForgotPassword"));
const ResetPassword = lazy(() => import("./pages/auth/ResetPassword"));
const PublicResume = lazy(() => import("./pages/resume/PublicResume"));

const Feed = lazy(() => import("./pages/feed/Feed"));
const MyPosts = lazy(() => import("./pages/feed/MyPosts"));
const SavedPosts = lazy(() => import("./pages/saved/SavedPosts"));
const Jobs = lazy(() => import("./pages/jobs/Jobs"));
const MyNetwork = lazy(() => import("./pages/network/MyNetwork"));
const UserProfile = lazy(() => import("./pages/network/UserProfile"));
const Notifications = lazy(() => import("./pages/notifications/Notifications"));
const SearchResults = lazy(() => import("./pages/search/SearchResults"));

const CandidateProfile = lazy(
  () => import("./pages/candidate.jsx/CandidateProfile")
);
const ResumeDashboard = lazy(() => import("./pages/resume/ResumeDashboard"));
const ResumeBuilder = lazy(() => import("./pages/resume/ResumeBuilder"));

const CompanyProfile = lazy(() => import("./pages/company/companyprofile"));

const AdminLanding = lazy(() => import("./pages/admin/AdminLanding"));
const AdminHome = lazy(() => import("./pages/admin/AdminHome"));
const AdminDashboard = lazy(() => import("./pages/admin/AdminDashboard"));
const NotFound = lazy(() => import("./pages/NotFound"));

function App() {
  return (
    <>
      <Toaster position="top-right" />
      <Suspense fallback={<AppPageSkeleton />}>
        <Routes>
          {/* Public routes */}
          <Route path="/login" element={<Login />} />
          <Route path="/admin/login" element={<AdminLogin />} />
          <Route path="/register" element={<Register />} />
          <Route path="/forgot-password" element={<ForgotPassword />} />
          <Route path="/reset-password/:token" element={<ResetPassword />} />
          <Route path="/resumes/:id" element={<PublicResume />} />

          {/* Protected routes */}
          <Route element={<ProtectedRoute />}>
            <Route element={<MainLayout />}>
              <Route path="/jobs" element={<Jobs />} />
              <Route path="/notifications" element={<Notifications />} />
              <Route path="/search" element={<SearchResults />} />

              <Route
                element={
                  <ProtectedRoute allowedRoles={["candidate", "company"]} />
                }
              >
                <Route path="/feed" element={<Feed />} />
                <Route path="/saved-posts" element={<SavedPosts />} />
                <Route path="/network" element={<MyNetwork />} />
                <Route path="/profile/:userId" element={<UserProfile />} />
                <Route path="/my-posts" element={<MyPosts />} />
              </Route>
            </Route>
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["candidate"]} />}>
            <Route path="/candidate/profile" element={<CandidateProfile />} />
            <Route path="/resume-builder" element={<ResumeDashboard />} />
            <Route path="/resume-builder/:id" element={<ResumeBuilder />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["company"]} />}>
            <Route path="/company/profile" element={<CompanyProfile />} />
          </Route>

          <Route element={<ProtectedRoute allowedRoles={["admin"]} />}>
            <Route path="/admin/landing" element={<AdminLanding />} />
            <Route path="/admin/home" element={<AdminHome />} />
            <Route path="/admin" element={<AdminDashboard />} />
          </Route>

          {/* Default route */}
          <Route path="/" element={<Landing />} />

          {/* Not Found */}
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </>
  );
}

export default App;
