import { Navigate, Route, Routes } from "react-router-dom";
import Auth from "./pages/Auth";
import CandidateDashboard from "./pages/candidate.jsx/Dashboard";

function App() {
  return (
    <Routes>
      <Route path="/" element={<Auth />} />
      <Route path="/candidate/dashboard" element={<CandidateDashboard />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
