
import { useEffect, useState } from "react";
import toast from "react-hot-toast";

import {
  UserRound,
  MapPin,
  Pencil,
  Save,
  X,
  Loader2,
} from "lucide-react";

import Navbar from "../../components/layout/Navbar";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

function CandidateProfile() {
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);

  const [formData, setFormData] = useState({
    headline: "",
    about: "",
    profileImage: "",
    location: "",
    skills: "",
  });

  // Education and experience states
  const [education, setEducation] = useState([]);
  const [experience, setExperience] = useState([]);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  // Fetch candidate profile
  const fetchProfile = async () => {
    try {
      setLoading(true);

      const response = await api.get("/candidates/me");

      const data =
        response.data.profile ||
        response.data.candidateProfile ||
        response.data;

      setProfile(data);

      setFormData({
        headline: data.headline || "",
        about: data.about || "",
        profileImage: data.profileImage || "",
        location: data.location || "",
        skills: Array.isArray(data.skills)
          ? data.skills.join(", ")
          : "",
      });

      // Load education and experience
      setEducation(data.education || []);
      setExperience(data.experience || []);

    } catch (error) {
      if (error.response?.status === 404) {
        setProfile(null);
        setEducation([]);
        setExperience([]);
        setEditing(true);
      } else {
        toast.error(
          error.response?.data?.message ||
          "Unable to load your profile."
        );
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProfile();
  }, []);

  // Handle form inputs
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Create or update profile
  const handleSubmit = async (e) => {
    e.preventDefault();

    try {
      setSaving(true);

      const payload = {
        headline: formData.headline.trim(),
        about: formData.about.trim(),
        profileImage: formData.profileImage.trim(),
        location: formData.location.trim(),

        skills: formData.skills
          .split(",")
          .map((skill) => skill.trim())
          .filter(Boolean),

        // Include education and experience
        education,
        experience,
      };

      const saveRequest = profile
        ? api.put("/candidates/me", payload)
        : api.post("/candidates", payload);

      await toast.promise(saveRequest, {
        loading: "Saving your profile...",
        success: "Profile saved successfully!",
        error: (error) =>
          error.response?.data?.message ||
          "Unable to save your profile.",
      });

      setEditing(false);

      await fetchProfile();

    } catch (error) {
      console.error("Profile save error:", error);
    } finally {
      setSaving(false);
    }
  };

  // Cancel editing
  const handleCancel = () => {
    if (!profile) return;

    setFormData({
      headline: profile.headline || "",
      about: profile.about || "",
      profileImage: profile.profileImage || "",
      location: profile.location || "",
      skills: Array.isArray(profile.skills)
        ? profile.skills.join(", ")
        : "",
    });

    // Restore original education and experience
    setEducation(profile.education || []);
    setExperience(profile.experience || []);

    setEditing(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f5f8]">
        <Navbar />

        <div className="flex min-h-[60vh] items-center justify-center gap-2 text-gray-500">
          <Loader2 className="animate-spin" size={20} />
          Loading profile...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f3f5f8]">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-8">

        {/* Profile Header */}
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">

          <div className="h-36 bg-gradient-to-r from-blue-600 to-indigo-500" />

          <div className="px-6 pb-6">

            <div className="-mt-12 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">

              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full border-4 border-white bg-blue-100 text-3xl font-bold text-blue-700 shadow-sm">

                {profile?.profileImage ? (
                  <img
                    src={profile.profileImage}
                    alt="Profile"
                    className="h-full w-full object-cover"
                  />
                ) : (
                  user?.name?.charAt(0)?.toUpperCase() ||
                  <UserRound size={36} />
                )}

              </div>

              {!editing && (
                <button
                  onClick={() => setEditing(true)}
                  className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  <Pencil size={16} />
                  Edit Profile
                </button>
              )}

            </div>

            <h1 className="mt-4 text-2xl font-bold text-gray-900">
              {user?.name || "Your Name"}
            </h1>

            <p className="mt-1 text-sm text-gray-600">
              {profile?.headline || "Add your professional headline"}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-gray-500">

              <span>{user?.email}</span>

              {profile?.location && (
                <span className="flex items-center gap-1">
                  <MapPin size={15} />
                  {profile.location}
                </span>
              )}

            </div>

          </div>
        </section>

        {/* Edit Profile Form */}
        {editing && (
          <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">

            <h2 className="mb-6 text-lg font-bold text-gray-900">
              {profile ? "Edit Your Profile" : "Create Your Profile"}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-5">

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Professional Headline
                </label>

                <input
                  name="headline"
                  value={formData.headline}
                  onChange={handleChange}
                  maxLength={150}
                  placeholder="e.g. MERN Stack Developer"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  About
                </label>

                <textarea
                  name="about"
                  value={formData.about}
                  onChange={handleChange}
                  rows={5}
                  placeholder="Tell people about yourself..."
                  className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Profile Image URL
                </label>

                <input
                  type="url"
                  name="profileImage"
                  value={formData.profileImage}
                  onChange={handleChange}
                  placeholder="Paste your profile image URL"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Location
                </label>

                <input
                  name="location"
                  value={formData.location}
                  onChange={handleChange}
                  placeholder="e.g. Indore, Madhya Pradesh"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Skills
                </label>

                <input
                  name="skills"
                  value={formData.skills}
                  onChange={handleChange}
                  placeholder="React, Node.js, MongoDB, JavaScript"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />

                <p className="mt-1 text-xs text-gray-400">
                  Separate skills using commas.
                </p>
              </div>

              <div className="flex flex-wrap justify-end gap-3 border-t border-gray-100 pt-5">

                {profile && (
                  <button
                    type="button"
                    onClick={handleCancel}
                    className="flex items-center gap-2 rounded-xl border border-gray-200 px-5 py-2.5 text-sm font-semibold text-gray-600 hover:bg-gray-50"
                  >
                    <X size={16} />
                    Cancel
                  </button>
                )}

                <button
                  type="submit"
                  disabled={saving}
                  className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  <Save size={16} />
                  {saving ? "Saving..." : "Save Profile"}
                </button>

              </div>
            </form>
          </section>
        )}

        {/* About Section */}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">

          <h2 className="text-lg font-bold text-gray-900">
            About
          </h2>

          <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-gray-600">
            {profile?.about ||
              "Add information about yourself to introduce yourself to your network."}
          </p>

        </section>

        {/* Skills Section */}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">

          <h2 className="text-lg font-bold text-gray-900">
            Skills
          </h2>

          <div className="mt-4 flex flex-wrap gap-2">

            {profile?.skills?.length > 0 ? (
              profile.skills.map((skill, index) => (
                <span
                  key={`${skill}-${index}`}
                  className="rounded-full bg-blue-50 px-4 py-2 text-sm font-medium text-blue-700"
                >
                  {skill}
                </span>
              ))
            ) : (
              <p className="text-sm text-gray-500">
                No skills added yet.
              </p>
            )}

          </div>
        </section>

      </main>
    </div>
  );
}

export default CandidateProfile;
