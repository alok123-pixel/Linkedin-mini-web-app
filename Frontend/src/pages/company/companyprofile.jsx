import { useEffect, useState } from "react";
import toast from "react-hot-toast";
import {
  Building2,
  Crown,
  GitBranch,
  Globe,
  Loader2,
  LocateFixed,
  MapPin,
  Network,
  Pencil,
  Plus,
  Save,
  Trash2,
  Users,
  X,
  BriefcaseBusiness,
} from "lucide-react";

import Navbar from "../../components/layout/Navbar";
import VerifiedBadge from "../../components/common/VerifiedBadge";
import CompanyHierarchySection, {
  CompanyHierarchyBadge,
} from "../../components/company/CompanyHierarchySection";
import api from "../../services/api";
import { useAuth } from "../../context/authContextObject";
import ImageUploadField from "../../components/ImageUploadField";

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
  addressLine: "",
  city: "",
  state: "",
  country: "",
  postalCode: "",
  latitude: null,
  longitude: null,
  logo: "",
  employeeCount: "",
  parentCompany: "",
  branches: [],
};

function parseLegacyLocation(locationText) {
  if (!locationText || typeof locationText !== "string") {
    return {};
  }
  const parts = locationText
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  if (parts.length === 1) {
    return { city: parts[0] };
  }
  if (parts.length === 2) {
    return { city: parts[0], country: parts[1] };
  }
  if (parts.length >= 3) {
    return {
      addressLine: parts.slice(0, parts.length - 3).join(", "),
      city: parts[parts.length - 3],
      state: parts[parts.length - 2],
      country: parts[parts.length - 1],
    };
  }
  return {};
}

function composeLocationSummary({
  addressLine,
  city,
  state,
  country,
  postalCode,
  location,
}) {
  const primaryParts = [city, state, country]
    .map((part) => part?.trim())
    .filter(Boolean);
  if (primaryParts.length > 0) {
    return primaryParts.join(", ");
  }

  const secondaryParts = [addressLine, postalCode]
    .map((part) => part?.trim())
    .filter(Boolean);
  if (secondaryParts.length > 0) {
    return secondaryParts.join(", ");
  }

  return (location || "").trim();
}

function formatFullLocation(profile) {
  const details = profile?.locationDetails;
  if (details) {
    const cityStateZip = [details.city, details.state, details.postalCode]
      .map((part) => part?.trim())
      .filter(Boolean)
      .join(", ");
    const fullParts = [
      details.addressLine?.trim(),
      cityStateZip,
      details.country?.trim(),
    ].filter(Boolean);
    if (fullParts.length > 0) {
      return fullParts.join(" · ");
    }
  }
  return profile?.location || "Not specified";
}

function mapProfileToForm(data) {
  const details = data?.locationDetails || {};
  const hasStructuredLocation = Boolean(
    details.addressLine ||
      details.city ||
      details.state ||
      details.country ||
      details.postalCode
  );
  const fallbackParsed = hasStructuredLocation
    ? {}
    : parseLegacyLocation(data?.location);

  return {
    companyName: data?.companyName || "",
    description: data?.description || "",
    website: data?.website || "",
    industry: data?.industry || "",
    location: data?.location || "",
    addressLine: details.addressLine || fallbackParsed.addressLine || "",
    city: details.city || fallbackParsed.city || "",
    state: details.state || fallbackParsed.state || "",
    country: details.country || fallbackParsed.country || "",
    postalCode: details.postalCode || "",
    latitude: typeof details.latitude === "number" ? details.latitude : null,
    longitude: typeof details.longitude === "number" ? details.longitude : null,
    logo: data?.logo || "",
    employeeCount: data?.employeeCount || "",
    parentCompany:
      typeof data?.parentCompany === "object" && data?.parentCompany?._id
        ? data.parentCompany._id
        : data?.parentCompany || "",
    branches: Array.isArray(data?.branches)
      ? data.branches.map((branch) => ({
          branchName: branch.branchName || "",
          location: branch.location || "",
          isMainBranch: Boolean(branch.isMainBranch),
        }))
      : [],
  };
}

async function reverseGeocodeCoordinates(latitude, longitude) {
  try {
    const nominatimResponse = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(
        latitude
      )}&lon=${encodeURIComponent(longitude)}&addressdetails=1`,
      { headers: { Accept: "application/json" } }
    );
    if (nominatimResponse.ok) {
      const payload = await nominatimResponse.json();
      const addr = payload?.address || {};
      const addressLine = [
        addr.house_number,
        addr.road || addr.pedestrian || addr.residential,
        addr.neighbourhood || addr.suburb,
      ]
        .filter(Boolean)
        .join(", ");

      const resolved = {
        addressLine,
        city:
          addr.city ||
          addr.town ||
          addr.village ||
          addr.municipality ||
          addr.state_district ||
          addr.county ||
          "",
        state: addr.state || "",
        country: addr.country || "",
        postalCode: addr.postcode || "",
      };
      if (
        resolved.addressLine ||
        resolved.city ||
        resolved.state ||
        resolved.country ||
        resolved.postalCode
      ) {
        return resolved;
      }
    }
  } catch {
    // Fall back to BigDataCloud client reverse geocoder below.
  }

  try {
    const fallbackResponse = await fetch(
      `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${encodeURIComponent(
        latitude
      )}&longitude=${encodeURIComponent(longitude)}&localityLanguage=en`
    );
    if (fallbackResponse.ok) {
      const data = await fallbackResponse.json();
      return {
        addressLine: "",
        city: data.city || data.locality || "",
        state: data.principalSubdivision || "",
        country: data.countryName || "",
        postalCode: data.postcode || "",
      };
    }
  } catch {
    // Coordinates are still preserved if offline.
  }

  return null;
}

function normalizeWebsiteUrl(url) {
  if (!url) return "";
  return /^https?:\/\//i.test(url) ? url : `https://${url}`;
}

function CompanyProfile() {
  const { user, updateUserProfileImage } = useAuth();

  const [profile, setProfile] = useState(null);
  const [companyHierarchy, setCompanyHierarchy] = useState(null);
  const [directoryCompanies, setDirectoryCompanies] = useState([]);
  const [parentSearch, setParentSearch] = useState("");
  const [formData, setFormData] = useState(INITIAL_FORM);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [editing, setEditing] = useState(false);
  const [detectingLocation, setDetectingLocation] = useState(false);

  useEffect(() => {
    let ignore = false;

    const loadProfile = async () => {
      try {
        const response = await api.get("/companies/me");
        if (ignore) return;

        const data = response.data.profile || response.data;
        setProfile(data);
        setCompanyHierarchy(response.data.companyHierarchy || null);
        setFormData(mapProfileToForm(data));
        updateUserProfileImage(data?.logo || "");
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
  }, [updateUserProfileImage]);

  useEffect(() => {
    if (!editing) return undefined;
    let ignore = false;

    const loadDirectory = async () => {
      try {
        const response = await api.get("/companies/directory", {
          params: parentSearch.trim()
            ? { search: parentSearch.trim() }
            : undefined,
        });
        if (!ignore) {
          setDirectoryCompanies(response.data?.companies || []);
        }
      } catch {
        // Directory lookup failure shouldn't block profile editing
      }
    };

    const timer = setTimeout(loadDirectory, 250);
    return () => {
      ignore = true;
      clearTimeout(timer);
    };
  }, [editing, parentSearch]);

  const handleAddBranch = () => {
    setFormData((previous) => ({
      ...previous,
      branches: [
        ...(previous.branches || []),
        {
          branchName: "",
          location: "",
          isMainBranch: (previous.branches || []).length === 0,
        },
      ],
    }));
  };

  const handleBranchFieldChange = (index, field, value) => {
    setFormData((previous) => {
      const updated = (previous.branches || []).map((branch, idx) => {
        if (field === "isMainBranch") {
          return {
            ...branch,
            isMainBranch: idx === index ? Boolean(value) : false,
          };
        }
        return idx === index ? { ...branch, [field]: value } : branch;
      });

      return { ...previous, branches: updated };
    });
  };

  const handleRemoveBranch = (index) => {
    setFormData((previous) => ({
      ...previous,
      branches: (previous.branches || []).filter((_, idx) => idx !== index),
    }));
  };

  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  const handleUseCurrentLocation = () => {
    if (!("geolocation" in navigator)) {
      toast.error("Geolocation is not supported by your browser.");
      return;
    }

    setDetectingLocation(true);
    navigator.geolocation.getCurrentPosition(
      async (position) => {
        const { latitude, longitude } = position.coords;

        try {
          const resolved = await reverseGeocodeCoordinates(latitude, longitude);

          setFormData((previous) => ({
            ...previous,
            addressLine: resolved?.addressLine ?? previous.addressLine,
            city: resolved?.city ?? previous.city,
            state: resolved?.state ?? previous.state,
            country: resolved?.country ?? previous.country,
            postalCode: resolved?.postalCode ?? previous.postalCode,
            latitude: Number(latitude.toFixed(6)),
            longitude: Number(longitude.toFixed(6)),
          }));

          if (resolved) {
            toast.success("Current location filled in! Review and save changes.");
          } else {
            toast.success(
              "Coordinates captured. Please enter city and country details."
            );
          }
        } finally {
          setDetectingLocation(false);
        }
      },
      (error) => {
        setDetectingLocation(false);
        if (error.code === error.PERMISSION_DENIED) {
          toast.error(
            "Location permission denied. Please allow location access in your browser."
          );
        } else if (error.code === error.TIMEOUT) {
          toast.error("Location request timed out. Please try again.");
        } else {
          toast.error("Unable to detect your current location.");
        }
      },
      { enableHighAccuracy: true, timeout: 10000, maximumAge: 60000 }
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.companyName.trim()) {
      toast.error("Company name is required");
      return;
    }

    try {
      setSaving(true);

      const locationDetails = {
        addressLine: formData.addressLine.trim(),
        city: formData.city.trim(),
        state: formData.state.trim(),
        country: formData.country.trim(),
        postalCode: formData.postalCode.trim(),
        latitude: formData.latitude,
        longitude: formData.longitude,
      };
      const locationSummary = composeLocationSummary(locationDetails);

      const normalizedBranches = (formData.branches || [])
        .map((branch) => ({
          branchName: branch.branchName.trim(),
          location: branch.location.trim(),
          isMainBranch: Boolean(branch.isMainBranch),
        }))
        .filter((branch) => branch.branchName);

      const payload = {
        companyName: formData.companyName.trim(),
        description: formData.description.trim(),
        website: formData.website.trim(),
        industry: formData.industry.trim(),
        location: locationSummary,
        locationDetails,
        logo: formData.logo.trim(),
        parentCompany: formData.parentCompany || null,
        branches: normalizedBranches,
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
        if (saveResponse.data.companyHierarchy !== undefined) {
          setCompanyHierarchy(saveResponse.data.companyHierarchy);
        }
        setFormData(mapProfileToForm(savedProfile));
        updateUserProfileImage(savedProfile.logo ?? formData.logo.trim());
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

            <div className="mt-4 flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold text-gray-900">
                {profile?.companyName || user?.name || "Your Company"}
              </h1>
              <VerifiedBadge
                verified={Boolean(
                  profile?.user?.isVerified ?? user?.isVerified
                )}
                variant="pill"
                showPending
              />
              <CompanyHierarchyBadge hierarchy={companyHierarchy} />
            </div>

            {!(profile?.user?.isVerified ?? user?.isVerified) && (
              <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 px-4 py-3 text-xs leading-relaxed text-amber-800">
                Your company account is currently <strong>pending admin verification</strong>.
                You can post and manage jobs now, and once verified by an admin,
                candidates will be able to see and apply to your job postings.
              </div>
            )}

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

              <div className="space-y-4 rounded-xl border border-gray-200 bg-gray-50/70 p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <label className="flex items-center gap-1.5 text-sm font-semibold text-gray-700">
                      <MapPin size={16} className="text-blue-600" />
                      Company Location
                    </label>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Enter your office address or auto-fill using your current location.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={handleUseCurrentLocation}
                    disabled={detectingLocation || saving}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-blue-200 bg-white px-3.5 py-2 text-xs font-semibold text-blue-700 shadow-sm transition hover:bg-blue-50 disabled:opacity-50"
                  >
                    {detectingLocation ? (
                      <Loader2 size={14} className="animate-spin" />
                    ) : (
                      <LocateFixed size={14} />
                    )}
                    {detectingLocation
                      ? "Detecting..."
                      : "Use Current Location"}
                  </button>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                    Street / Office Address
                  </label>
                  <input
                    name="addressLine"
                    value={formData.addressLine}
                    onChange={handleChange}
                    placeholder="e.g. 12th Main Road, Indiranagar"
                    className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                      City
                    </label>
                    <input
                      name="city"
                      value={formData.city}
                      onChange={handleChange}
                      placeholder="e.g. Bengaluru"
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                      State / Province
                    </label>
                    <input
                      name="state"
                      value={formData.state}
                      onChange={handleChange}
                      placeholder="e.g. Karnataka"
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                    />
                  </div>
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                      Country
                    </label>
                    <input
                      name="country"
                      value={formData.country}
                      onChange={handleChange}
                      placeholder="e.g. India"
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                    />
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-gray-600">
                      Postal / ZIP Code
                    </label>
                    <input
                      name="postalCode"
                      value={formData.postalCode}
                      onChange={handleChange}
                      placeholder="e.g. 560038"
                      className="w-full rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-sm outline-none focus:border-blue-500 focus:ring-4 focus:ring-blue-50"
                    />
                  </div>
                </div>

                {formData.latitude != null && formData.longitude != null && (
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-blue-100 bg-blue-50/70 px-3 py-2 text-xs text-blue-700">
                    <span>
                      GPS Coordinates: {formData.latitude}, {formData.longitude}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setFormData((previous) => ({
                          ...previous,
                          latitude: null,
                          longitude: null,
                        }))
                      }
                      className="font-semibold text-blue-700 underline hover:text-blue-900"
                    >
                      Clear Coordinates
                    </button>
                  </div>
                )}
              </div>

              <ImageUploadField
                label="Company Logo"
                value={formData.logo}
                onChange={(url) =>
                  setFormData((previous) => ({
                    ...previous,
                    logo: url,
                  }))
                }
                kind="profile"
                placeholder="Paste your company logo URL or upload"
                showPreview={false}
              />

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

              {/* Company Hierarchy & Branches */}
              <div className="space-y-5 rounded-2xl border border-gray-200 bg-gray-50/70 p-4 sm:p-5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="flex items-center gap-2 text-sm font-bold text-gray-900">
                      <Network size={16} className="text-blue-600" />
                      Parent Company &amp; Branches
                    </h3>
                    <p className="mt-0.5 text-xs text-gray-500">
                      Link a parent company account if this is a branch, or list
                      your main branch (Parent Company) and office branches.
                    </p>
                  </div>
                </div>

                {/* Parent Company Selector */}
                <div className="space-y-2 rounded-xl border border-gray-200 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <label className="text-xs font-semibold uppercase tracking-wide text-gray-600">
                      Parent Company (Optional — if this account is a branch)
                    </label>
                    {formData.parentCompany && (
                      <button
                        type="button"
                        onClick={() =>
                          setFormData((prev) => ({
                            ...prev,
                            parentCompany: "",
                          }))
                        }
                        className="text-xs font-semibold text-red-600 hover:underline"
                      >
                        Detach Parent Company
                      </button>
                    )}
                  </div>

                  <input
                    type="text"
                    value={parentSearch}
                    onChange={(e) => setParentSearch(e.target.value)}
                    placeholder="Search registered parent company by name or location..."
                    className="w-full rounded-xl border border-gray-200 px-3.5 py-2 text-sm outline-none focus:border-blue-500"
                  />

                  <select
                    name="parentCompany"
                    value={formData.parentCompany}
                    onChange={handleChange}
                    className="w-full rounded-xl border border-gray-200 bg-white px-3.5 py-2.5 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="">
                      None — Standalone or Main Parent Company
                    </option>
                    {companyHierarchy?.parentCompany &&
                      !directoryCompanies.some(
                        (item) =>
                          item.userId === companyHierarchy.parentCompany.userId
                      ) && (
                        <option value={companyHierarchy.parentCompany.userId}>
                          {companyHierarchy.parentCompany.companyName}
                          {companyHierarchy.parentCompany.location
                            ? ` (${companyHierarchy.parentCompany.location})`
                            : ""}
                        </option>
                      )}
                    {directoryCompanies.map((item) => (
                      <option key={item.userId} value={item.userId}>
                        {item.companyName}
                        {item.location ? ` (${item.location})` : ""}
                      </option>
                    ))}
                  </select>
                </div>

                {/* In-Profile Office Branches */}
                <div className="space-y-3 rounded-xl border border-gray-200 bg-white p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-gray-600">
                        Office Branches
                      </p>
                      <p className="text-xs text-gray-400">
                        Mark the main branch as Parent Company; other branches
                        will display as Branch.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleAddBranch}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                    >
                      <Plus size={14} />
                      Add Branch
                    </button>
                  </div>

                  {formData.branches.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-gray-200 py-4 text-center text-xs text-gray-400">
                      No office branches added yet. Click &ldquo;Add Branch&rdquo;
                      to list your main headquarters and regional offices.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {formData.branches.map((branch, index) => (
                        <div
                          key={index}
                          className="rounded-xl border border-gray-200 bg-gray-50/70 p-3.5"
                        >
                          <div className="grid gap-3 sm:grid-cols-2">
                            <div>
                              <label className="mb-1 block text-xs font-medium text-gray-600">
                                Branch Name *
                              </label>
                              <input
                                type="text"
                                value={branch.branchName}
                                onChange={(e) =>
                                  handleBranchFieldChange(
                                    index,
                                    "branchName",
                                    e.target.value
                                  )
                                }
                                placeholder="e.g., Bengaluru HQ or Pune Branch"
                                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                              />
                            </div>
                            <div>
                              <label className="mb-1 block text-xs font-medium text-gray-600">
                                Branch Location
                              </label>
                              <input
                                type="text"
                                value={branch.location}
                                onChange={(e) =>
                                  handleBranchFieldChange(
                                    index,
                                    "location",
                                    e.target.value
                                  )
                                }
                                placeholder="e.g., Bengaluru, Karnataka"
                                className="w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500"
                              />
                            </div>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-medium text-gray-700">
                              <input
                                type="checkbox"
                                checked={Boolean(branch.isMainBranch)}
                                onChange={(e) =>
                                  handleBranchFieldChange(
                                    index,
                                    "isMainBranch",
                                    e.target.checked
                                  )
                                }
                                className="h-4 w-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                              />
                              <span className="inline-flex items-center gap-1">
                                <Crown
                                  size={12}
                                  className={
                                    branch.isMainBranch
                                      ? "text-blue-600"
                                      : "text-gray-400"
                                  }
                                />
                                Main Branch (Displays as Parent Company)
                              </span>
                            </label>

                            <div className="flex items-center gap-2">
                              <span
                                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  branch.isMainBranch
                                    ? "bg-blue-600 text-white"
                                    : "bg-slate-200 text-slate-700"
                                }`}
                              >
                                {branch.isMainBranch ? (
                                  <>
                                    <Crown size={10} />
                                    Parent Company
                                  </>
                                ) : (
                                  <>
                                    <GitBranch size={10} />
                                    Branch
                                  </>
                                )}
                              </span>
                              <button
                                type="button"
                                onClick={() => handleRemoveBranch(index)}
                                className="inline-flex items-center gap-1 rounded-lg p-1.5 text-xs font-medium text-red-600 hover:bg-red-50"
                                aria-label="Remove branch"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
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
                {formatFullLocation(profile)}
              </dd>
              {profile?.locationDetails?.latitude != null &&
                profile?.locationDetails?.longitude != null && (
                  <p className="mt-1 text-xs text-gray-500">
                    Coordinates: {profile.locationDetails.latitude},{" "}
                    {profile.locationDetails.longitude}
                  </p>
                )}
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

        <div className="mt-6">
          <CompanyHierarchySection
            hierarchy={companyHierarchy}
            companyName={profile?.companyName}
          />
        </div>
      </main>
    </div>
  );
}

export default CompanyProfile;
