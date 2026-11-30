import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Building2,
  Globe,
  Loader2,
  MapPin,
  Pencil,
  Save,
  Users,
  X,
  BriefcaseBusiness,
} from "lucide-react";

import Navbar from "../../components/layout/Navbar";
import api from "../../services/api";
import { useAuth } from "../../context/AuthContext";

const EMPLOYEE_COUNT_OPTIONS = [
  "1-10",
  "11-50",
  "51-200",
  "201-500",
  "501-1000",
  "1000+",
];

const INITIAL_FORM = {
  companyName: "",
  description: "",
  website: "",
  industry: "",
  location: "",
  logo: "",
  employeeCount: "",
};

function mapProfileToForm(data) {
  return {
    companyName: data?.companyName || "",
    description: data?.description || "",
    website: data?.website || "",
    industry: data?.industry || "",
    location: data?.location || "",
    logo: data?.logo || "",
    employeeCount: data?.employeeCount || "",
  };
}

function normalizeWebsiteUrl(url) {
  if (!url) return "";
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

function CompanyProfile() {
  const { user } = useAuth();

  const [profile, setProfile] = useState(null);
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let ignore = false;

    const loadProfile = async () => {
      try {
        const response = await api.get("/companies/me");
        if (ignore) return;

        const data = response.data.profile || response.data;
        setProfile(data);
        setFormData(mapProfileToForm(data));
      } catch (error) {
        if (ignore) return;

        if (error.response?.status === 404) {
          setProfile(null);
          setEditing(true);
        } else {
          toast.error(
            error.response?.data?.message ||
              "Unable to load company profile."
          );
        }
      } finally {
        if (!ignore) {
          setLoading(false);
        }
      }
    };

    loadProfile();

    return () => {
      ignore = true;
    };
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.companyName.trim()) {
      toast.error("Company name is required");
      return;
    }

    try {
      setSaving(true);

      const payload = {
        companyName: formData.companyName.trim(),
        description: formData.description.trim(),
        website: formData.website.trim(),
        industry: formData.industry.trim(),
        location: formData.location.trim(),
        logo: formData.logo.trim(),
        ...(formData.employeeCount
          ? { employeeCount: formData.employeeCount }
          : {}),
      };

      const saveRequest = profile
        ? api.put("/companies/me", payload)
        : api.post("/companies", payload);

      const saveResponse = await toast.promise(saveRequest, {
        loading: "Saving company profile...",
        success: "Company profile saved successfully!",
        error: (error) =>
          error.response?.data?.message ||
          "Unable to save company profile.",
      });

      const savedProfile = saveResponse.data.profile || saveResponse.data;
      if (savedProfile) {
        setProfile(savedProfile);
        setFormData(mapProfileToForm(savedProfile));
      }

      setEditing(false);
    } catch (error) {
      console.error("Company profile save error:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleCancel = () => {
    if (!profile) return;
    setFormData(mapProfileToForm(profile));
    setEditing(false);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f5f8]">
        <Navbar />

        <div className="flex min-h-[60vh] items-center justify-center gap-2 text-gray-500">
          <Loader2 className="animate-spin" size={20} />
          Loading company profile...
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f3f5f8]">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-8">
        {/* COMPANY HEADER */}
        <section className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
          <div className="h-36 bg-gradient-to-r from-blue-600 to-indigo-500" />

          <div className="px-6 pb-6">
            <div className="-mt-12 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
              <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-2xl border-4 border-white bg-blue-100 text-3xl font-bold text-blue-700 shadow-sm">
                {profile?.logo ? (
                  <img
                    src={profile.logo}
                    alt={profile.companyName || "Company logo"}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <Building2 size={36} />
                )}
              </div>

              {!editing && (
                <button
                  type="button"
                  onClick={() => setEditing(true)}
                  className="flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-700"
                >
                  <Pencil size={16} />
                  Edit Profile
                </button>
              )}
            </div>

            <h1 className="mt-4 text-2xl font-bold text-gray-900">
              {profile?.companyName || user?.name || "Your Company"}
            </h1>

            <p className="mt-1 text-sm text-gray-600">
              {profile?.industry || "Add your company industry"}
            </p>

            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm text-gray-500">
              <span>{user?.email}</span>

              {profile?.location && (
                <span className="flex items-center gap-1">
                  <MapPin size={15} />
                  {profile.location}
                </span>
              )}

              {profile?.employeeCount && (
                <span className="flex items-center gap-1">
                  <Users size={15} />
                  {profile.employeeCount} employees
                </span>
              )}

              {profile?.website && (
                <a
                  href={normalizeWebsiteUrl(profile.website)}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-1 font-medium text-blue-600 hover:underline"
                >
                  <Globe size={15} />
                  {profile.website}
                </a>
              )}
            </div>
          </div>
        </section>

        {/* CREATE / EDIT COMPANY PROFILE FORM */}
        {editing && (
          <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
            <h2 className="mb-6 text-lg font-bold text-gray-900">
              {profile ? "Edit Company Profile" : "Create Company Profile"}
            </h2>

            <form onSubmit={handleSubmit} className="space-y-5">
              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Company Name
                </label>

                <input
                  name="companyName"
                  value={formData.companyName}
                  onChange={handleChange}
                  placeholder="e.g. Acme Tech Pvt. Ltd."
                  required
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Industry
                  </label>

                  <input
                    name="industry"
                    value={formData.industry}
                    onChange={handleChange}
                    placeholder="e.g. Software Development"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Company Size
                  </label>

                  <select
                    name="employeeCount"
                    value={formData.employeeCount}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  >
                    <option value="">Select company size</option>
                    {EMPLOYEE_COUNT_OPTIONS.map((size) => (
                      <option key={size} value={size}>
                        {size} employees
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Location
                  </label>

                  <input
                    name="location"
                    value={formData.location}
                    onChange={handleChange}
                    placeholder="e.g. Bengaluru, India"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Website
                  </label>

                  <input
                    name="website"
                    value={formData.website}
                    onChange={handleChange}
                    placeholder="https://example.com"
                    className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  />
                </div>
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Company Logo URL
                </label>

                <input
                  type="url"
                  name="logo"
                  value={formData.logo}
                  onChange={handleChange}
                  placeholder="Paste your company logo image URL"
                  className="w-full rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  About Company
                </label>

                <textarea
                  name="description"
                  value={formData.description}
                  onChange={handleChange}
                  rows={5}
                  placeholder="Describe your company's mission, products, and culture..."
                  className="w-full resize-none rounded-xl border border-gray-200 px-4 py-3 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                />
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

        {/* ABOUT COMPANY */}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="text-lg font-bold text-gray-900">About</h2>

          <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-gray-600">
            {profile?.description ||
              "Add a company overview so candidates can learn about your mission and work."}
          </p>
        </section>

        {/* COMPANY DETAILS */}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
          <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
            <BriefcaseBusiness size={20} />
            Company Overview
          </h2>

          <dl className="mt-4 grid gap-4 sm:grid-cols-2">
            <div className="rounded-xl bg-gray-50 p-4">
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                Industry
              </dt>
              <dd className="mt-1 text-sm font-medium text-gray-800">
                {profile?.industry || "Not specified"}
              </dd>
            </div>

            <div className="rounded-xl bg-gray-50 p-4">
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                Company Size
              </dt>
              <dd className="mt-1 text-sm font-medium text-gray-800">
                {profile?.employeeCount
                  ? `${profile.employeeCount} employees`
                  : "Not specified"}
              </dd>
            </div>

            <div className="rounded-xl bg-gray-50 p-4">
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                Location
              </dt>
              <dd className="mt-1 text-sm font-medium text-gray-800">
                {profile?.location || "Not specified"}
              </dd>
            </div>

            <div className="rounded-xl bg-gray-50 p-4">
              <dt className="text-xs font-semibold uppercase tracking-wide text-gray-400">
                Website
              </dt>
              <dd className="mt-1 text-sm font-medium text-gray-800">
                {profile?.website ? (
                  <a
                    href={normalizeWebsiteUrl(profile.website)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    {profile.website}
                  </a>
                ) : (
                  "Not specified"
                )}
              </dd>
            </div>
          </dl>
        </section>
      </main>
    </div>
  );
}

export default CompanyProfile;
