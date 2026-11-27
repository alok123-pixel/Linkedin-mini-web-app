
import {
  TrendingUp,
  BriefcaseBusiness,
  Users,
  ArrowRight,
} from "lucide-react";

const RightSidebar = () => {

  const trendingJobs = [
    {
      id: 1,
      title: "MERN Stack Developer",
      company: "Tech Solutions",
      location: "Bengaluru",
    },
    {
      id: 2,
      title: "Frontend Developer",
      company: "Digital Labs",
      location: "Remote",
    },
    {
      id: 3,
      title: "React Developer",
      company: "Innovate Tech",
      location: "Hyderabad",
    },
  ];

  const suggestions = [
    {
      id: 1,
      name: "Rahul Sharma",
      profession: "Full Stack Developer",
    },
    {
      id: 2,
      name: "Priya Verma",
      profession: "UI/UX Designer",
    },
    {
      id: 3,
      name: "Vikas Patel",
      profession: "Software Engineer",
    },
  ];

  return (
    <div className="space-y-5">

      {/* Trending Jobs */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-4">

        <div className="flex items-center gap-2 mb-4">
          <TrendingUp size={19} className="text-indigo-600" />
          <h2 className="font-bold text-gray-900">
            Trending Jobs
          </h2>
        </div>

        <div className="space-y-4">

          {trendingJobs.map((job) => (
            <div key={job.id}>
              <div className="flex gap-2">
                <div className="w-9 h-9 bg-indigo-50 rounded-lg flex items-center justify-center shrink-0">
                  <BriefcaseBusiness
                    size={17}
                    className="text-indigo-600"
                  />
                </div>

                <div>
                  <h3 className="text-sm font-semibold text-gray-800">
                    {job.title}
                  </h3>

                  <p className="text-xs text-gray-500 mt-1">
                    {job.company}
                  </p>

                  <p className="text-xs text-gray-400 mt-1">
                    {job.location}
                  </p>
                </div>
              </div>
            </div>
          ))}

        </div>

        <button className="flex items-center gap-2 text-sm text-indigo-600 font-semibold mt-5 hover:gap-3 transition-all">
          Explore Jobs <ArrowRight size={16} />
        </button>

      </div>

      {/* Suggested Connections */}
      <div className="bg-white border border-gray-100 rounded-2xl shadow-sm p-4">

        <div className="flex items-center gap-2 mb-4">
          <Users size={19} className="text-indigo-600" />
          <h2 className="font-bold text-gray-900">
            People You May Know
          </h2>
        </div>

        <div className="space-y-4">

          {suggestions.map((person) => (
            <div
              key={person.id}
              className="flex items-center gap-3"
            >
              <div className="w-10 h-10 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-600 shrink-0">
                <Users size={18} />
              </div>

              <div className="flex-1 min-w-0">
                <h3 className="text-sm font-semibold text-gray-800">
                  {person.name}
                </h3>

                <p className="text-xs text-gray-500 truncate">
                  {person.profession}
                </p>
              </div>

              <button className="text-xs font-semibold text-indigo-600 border border-indigo-200 rounded-full px-3 py-1.5 hover:bg-indigo-50 transition">
                Connect
              </button>
            </div>
          ))}

        </div>

        <button className="flex items-center gap-2 text-sm text-indigo-600 font-semibold mt-5 hover:gap-3 transition-all">
          View All <ArrowRight size={16} />
        </button>

      </div>

    </div>
  );
};

export default RightSidebar;
