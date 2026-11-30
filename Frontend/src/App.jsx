import {Routes,Route,Navigate} from 'react-router-dom'
import Login from './pages/auth/Login';
import Register from './pages/auth/register';
import ProtectedRoute from './routes/ProtectedRoutes';
import Feed from './pages/feed/Feed';
import CandidateProfile from './pages/candidate.jsx/candidateProfile';
import {Toaster} from 'react-hot-toast'



function App() {
  return (
    <>
    <Toaster position="top-right" />
     <Routes>
       {/* Public routes */}
       <Route path='/login' element={<Login/>} />
       <Route path='/register' element={<Register/>} />

       {/* Protected routes */}
       <Route element={<ProtectedRoute/>}>
         <Route path='/feed' element={<Feed/>} />
          <Route path="/candidate/profile" element={<CandidateProfile />} />
       </Route>

       {/* Default route */}
       <Route path='/' element={<Navigate to='/feed' replace />} />


       {/* Not Found */}
      <Route path="*" element={<Navigate to="/login" replace />} />



     </Routes>
     </>
  );
}

export default App;
