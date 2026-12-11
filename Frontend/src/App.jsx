import {Routes,Route,Navigate} from 'react-router-dom'
import Login from './pages/auth/Login';
import Register from './pages/auth/register';
import ProtectedRoute from './routes/ProtectedRoutes';
import Feed from './pages/feed/Feed';
import CandidateProfile from './pages/candidate.jsx/CandidateProfile';
import CompanyProfile from './pages/company/companyprofile';
import Jobs from './pages/jobs/Jobs';
import MyNetwork from './pages/network/MyNetwork';
import UserProfile from './pages/network/UserProfile';
import MyPosts from './pages/feed/MyPosts';
import SavedPosts from './pages/saved/SavedPosts';
import ResumeDashboard from './pages/resume/ResumeDashboard';
import ResumeBuilder from './pages/resume/ResumeBuilder';
import PublicResume from './pages/resume/PublicResume';
import Landing from './pages/Landing';
import Notifications from './pages/notifications/Notifications';
import SearchResults from './pages/search/SearchResults';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminHome from './pages/admin/AdminHome';
import AdminLanding from './pages/admin/AdminLanding';
import AdminLogin from './pages/admin/AdminLogin';
import ForgotPassword from './pages/auth/ForgotPassword';
import ResetPassword from './pages/auth/ResetPassword';
import {Toaster} from 'react-hot-toast'



function App() {
  return (
    <>
    <Toaster position="top-right" />
     <Routes>
       {/* Public routes */}
       <Route path='/login' element={<Login/>} />
       <Route path='/admin/login' element={<AdminLogin/>} />
       <Route path='/register' element={<Register/>} />
       <Route path='/forgot-password' element={<ForgotPassword/>} />
       <Route path='/reset-password/:token' element={<ResetPassword/>} />
       <Route path='/resumes/:id' element={<PublicResume/>} />

       {/* Protected routes */}
       <Route element={<ProtectedRoute/>}>
         <Route path='/jobs' element={<Jobs/>} />
         <Route path='/notifications' element={<Notifications/>} />
         <Route path='/search' element={<SearchResults/>} />
       </Route>

       <Route element={<ProtectedRoute allowedRoles={["candidate", "company"]} />}>
         <Route path='/feed' element={<Feed/>} />
         <Route path='/saved-posts' element={<SavedPosts/>} />
         <Route path='/network' element={<MyNetwork/>} />
         <Route path='/profile/:userId' element={<UserProfile/>} />
         <Route path='/my-posts' element={<MyPosts/>} />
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
       <Route path='/' element={<Landing/>} />


       {/* Not Found */}
      <Route path="*" element={<Navigate to="/login" replace />} />



     </Routes>
     </>
  );
}

export default App;
