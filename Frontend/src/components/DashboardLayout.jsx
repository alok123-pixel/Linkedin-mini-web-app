
import Navbar from "./Navbar";
import Sidebar from "./sidebar";


const DashboardLayout = ({ children, role = "candidate", user, onLogout }) => {
  return (
    <div className="min-h-screen bg-indigo-50">

      {/* Top Navbar */}
      <div className="px-4 pt-4">
        <Navbar />
      </div>

      {/* Dashboard Content */}
      <div className="max-w-7xl mx-auto px-4 py-6">

        <div className="grid grid-cols-1 md:grid-cols-[260px_minmax(0,1fr)] gap-6">

          {/* Left Sidebar */}
          <div className="md:sticky md:top-6 md:self-start">
            <Sidebar
              role={role}
              user={user}
              onLogout={onLogout}
            />
          </div>

          {/* Main Content */}
          <main className="min-w-0">
            {children}
          </main>

        </div>

      </div>
    </div>
  );
};

export default DashboardLayout;
