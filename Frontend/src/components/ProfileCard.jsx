
import { UserRound, MapPin, BriefcaseBusiness } from "lucide-react";

const ProfileCard = ({ user }) => {
  return (
    <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">

      {/* Cover */}
      <div className="h-20 bg-gradient-to-r from-indigo-500 to-violet-500" />

      {/* Profile Information */}
      <div className="px-4 pb-5">

        <div className="w-16 h-16 rounded-full bg-indigo-100 border-4 border-white -mt-8 flex items-center justify-center text-indigo-600">
          <UserRound size={30} />
        </div>

        <h2 className="font-bold text-gray-900 mt-2">
          {user?.name || "Your Name"}
        </h2>

        <p className="text-sm text-gray-500 mt-1">
          {user?.profession || "MERN Stack Developer"}
        </p>

        <div className="flex items-center gap-2 text-xs text-gray-500 mt-3">
          <MapPin size={14} />
          {user?.location || "Bengaluru, India"}
        </div>

        <div className="flex items-center gap-2 text-xs text-gray-500 mt-2">
          <BriefcaseBusiness size={14} />
          Open to opportunities
        </div>

        <div className="border-t border-gray-100 mt-4 pt-4 space-y-3">

          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Profile views</span>
            <span className="font-semibold text-indigo-600">128</span>
          </div>

          <div className="flex justify-between text-sm">
            <span className="text-gray-500">Post impressions</span>
            <span className="font-semibold text-indigo-600">342</span>
          </div>

        </div>

        <button className="w-full mt-4 border border-indigo-600 text-indigo-600 rounded-lg py-2 text-sm font-semibold hover:bg-indigo-50 transition">
          View Profile
        </button>

      </div>
    </div>
  );
};

export default ProfileCard;
