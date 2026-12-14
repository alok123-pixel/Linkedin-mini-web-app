
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "react-router-dom";
import toast from "react-hot-toast";

import {
  UserRound,
  MapPin,
  Pencil,
  Save,
  X,
  Loader2,
  GraduationCap,
  BriefcaseBusiness,
  Plus,
  Trash2,
} from "lucide-react";

import Navbar from "../../components/layout/Navbar";
import api from "../../services/api";
import { useAuth } from "../../context/authContextObject";
import ImageUploadField from "../../components/ImageUploadField";

function CandidateProfile() {
  const { user, updateUserProfileImage } = useAuth();
  const [searchParams] = useSearchParams();
  const shouldAutoEdit = searchParams.get("edit") === "true";
  const focusSection = searchParams.get("section") || "";
  const skillsInputRef = useRef(null);

  const [profile, setProfile] = useState(null);

  const [formData, setFormData] = useState({
    headline: "",
    about: "",
    profileImage: "",
    location: "",
    skills: "",
  });

  // Education and experience data
  const [education, setEducation] = useState([]);
  const [experience, setExperience] = useState([]);

  // Education form states
  const [showEducationForm, setShowEducationForm] = useState(false);
  const [editingEducationIndex, setEditingEducationIndex] = useState(null);

  const [educationForm, setEducationForm] = useState({
    institution: "",
    degree: "",
    fieldOfStudy: "",
    startDate: "",
    endDate: "",
    description: "",
  });

  // Experience form states
  const [showExperienceForm, setShowExperienceForm] = useState(false);
  const [editingExperienceIndex, setEditingExperienceIndex] = useState(null);

  const [experienceForm, setExperienceForm] = useState({
    companyName: "",
    position: "",
    employementType: "Full-time",
    startDate: "",
    endDate: "",
    currentlyWorking: false,
    description: "",
  });

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [savingSection, setSavingSection] = useState(false);
  const [editing, setEditing] = useState(shouldAutoEdit);

  // Convert date into input-compatible format
  const formatDate = (date) => {
    if (!date) return "";

    const parsedDate = new Date(date);

    if (Number.isNaN(parsedDate.getTime())) return "";

    return parsedDate.toISOString().slice(0, 10);
  };

  const serializeEducation = (items) =>
    items.map((item) => ({
      institution: item.institution,
      degree: item.degree,
      fieldOfStudy: item.fieldOfStudy,
      startDate: item.startDate || null,
      endDate: item.endDate || null,
      description: item.description,
    }));

  const serializeExperience = (items) =>
    items.map((item) => ({
      companyName: item.companyName,
      position: item.position,
      employementType: item.employementType,
      startDate: item.startDate || null,
      endDate: item.currentlyWorking ? null : item.endDate || null,
      currentlyWorking: item.currentlyWorking,
      description: item.description,
    }));

  // Fetch candidate profile on mount
  useEffect(() => {
    let ignore = false;

    const loadProfile = async () => {
      try {
        const response = await api.get("/candidates/me");
        if (ignore) return;

        const data =
          response.data.profile ||
          response.data.candidateProfile ||
          response.data;

        setProfile(data);
        updateUserProfileImage(data?.profileImage || "");

        setFormData({
          headline: data.headline || "",
          about: data.about || "",
          profileImage: data.profileImage || "",
          location: data.location || "",
          skills: Array.isArray(data.skills)
            ? data.skills.join(", ")
            : "",
        });

        setEducation(Array.isArray(data.education) ? data.education : []);
        setExperience(Array.isArray(data.experience) ? data.experience : []);
      } catch (error) {
        if (ignore) return;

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
    if (!loading && editing && focusSection === "skills") {
      requestAnimationFrame(() => {
        skillsInputRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
        skillsInputRef.current?.focus();
      });
    }
  }, [loading, editing, focusSection]);

  // Handle profile inputs
  const handleChange = (e) => {
    const { name, value } = e.target;

    setFormData((previous) => ({
      ...previous,
      [name]: value,
    }));
  };

  // Save complete candidate profile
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

        education: serializeEducation(education),
        experience: serializeExperience(experience),
      };

      const saveRequest = profile
        ? api.put("/candidates/me", payload)
        : api.post("/candidates", payload);

      const saveResponse = await toast.promise(saveRequest, {
        loading: "Saving your profile...",
        success: "Profile saved successfully!",
        error: (error) =>
          error.response?.data?.message ||
          "Unable to save your profile.",
      });

      const savedProfile =
        saveResponse.data.profile ||
        saveResponse.data.candidateProfile ||
        saveResponse.data;

      if (savedProfile) {
        setProfile(savedProfile);
        updateUserProfileImage(
          savedProfile.profileImage ?? formData.profileImage.trim()
        );
        setEducation(
          Array.isArray(savedProfile.education)
            ? savedProfile.education
            : education
        );
        setExperience(
          Array.isArray(savedProfile.experience)
            ? savedProfile.experience
            : experience
        );
      }

      setEditing(false);
    } catch (error) {
      console.error("Profile save error:", error);
    } finally {
      setSaving(false);
    }
  };

  // Persist section updates (education / experience) directly without toggling main edit form
  const saveProfileSections = async (updates, messages) => {
    try {
      setSavingSection(true);

      const saveRequest = profile
        ? api.put("/candidates/me", updates)
        : api.post("/candidates", {
            headline: formData.headline.trim(),
            about: formData.about.trim(),
            profileImage: formData.profileImage.trim(),
            location: formData.location.trim(),
            skills: formData.skills
              .split(",")
              .map((skill) => skill.trim())
              .filter(Boolean),
            education: serializeEducation(education),
            experience: serializeExperience(experience),
            ...updates,
          });

      const response = await toast.promise(saveRequest, {
        loading: messages.loading,
        success: messages.success,
        error: (error) =>
          error.response?.data?.message || messages.error,
      });

      const savedProfile =
        response.data.profile ||
        response.data.candidateProfile ||
        response.data;

      if (savedProfile) {
        setProfile(savedProfile);
        updateUserProfileImage(
          savedProfile.profileImage ?? formData.profileImage.trim()
        );
        setEducation(
          Array.isArray(savedProfile.education)
            ? savedProfile.education
            : education
        );
        setExperience(
          Array.isArray(savedProfile.experience)
            ? savedProfile.experience
            : experience
        );
      }

      return true;
    } catch (error) {
      console.error("Section save error:", error);
      return false;
    } finally {
      setSavingSection(false);
    }
  };

  // Cancel main profile editing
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

    setEditing(false);
  };

  // ==============================
  // EDUCATION FUNCTIONS
  // ==============================

  const handleEducationChange = (e) => {
    const { name, value } = e.target;

    setEducationForm((prev) => ({
      ...prev,
      [name]: value,
    }));
  };

  const resetEducationForm = () => {
    setEducationForm({
      institution: "",
      degree: "",
      fieldOfStudy: "",
      startDate: "",
      endDate: "",
      description: "",
    });

    setShowEducationForm(false);
    setEditingEducationIndex(null);
  };

  // Add or update education
  const handleEducationSubmit = async (e) => {
    e.preventDefault();

    if (
      !educationForm.institution.trim() ||
      !educationForm.degree.trim()
    ) {
      toast.error("Institution and degree are required");
      return;
    }

    if (
      educationForm.startDate &&
      educationForm.endDate &&
      educationForm.endDate < educationForm.startDate
    ) {
      toast.error("End date cannot be before start date");
      return;
    }

    const newEducation = {
      ...educationForm,
      institution: educationForm.institution.trim(),
      degree: educationForm.degree.trim(),
      fieldOfStudy: educationForm.fieldOfStudy.trim(),
      description: educationForm.description.trim(),
    };

    const isEditingItem = editingEducationIndex !== null;
    const updatedEducation = isEditingItem
      ? education.map((item, index) =>
          index === editingEducationIndex ? newEducation : item
        )
      : [...education, newEducation];

    const saved = await saveProfileSections(
      { education: serializeEducation(updatedEducation) },
      {
        loading: isEditingItem ? "Updating education..." : "Adding education...",
        success: isEditingItem ? "Education updated" : "Education added",
        error: "Unable to save education.",
      }
    );

    if (saved) {
      resetEducationForm();
    }
  };

  // Edit education
  const handleEditEducation = (index) => {
    const item = education[index];

    setEducationForm({
      institution: item.institution || "",
      degree: item.degree || "",
      fieldOfStudy: item.fieldOfStudy || "",
      startDate: formatDate(item.startDate),
      endDate: formatDate(item.endDate),
      description: item.description || "",
    });

    setEditingEducationIndex(index);
    setShowEducationForm(true);
  };

  // Delete education
  const handleDeleteEducation = async (index) => {
    const updatedEducation = education.filter((_, i) => i !== index);

    await saveProfileSections(
      { education: serializeEducation(updatedEducation) },
      {
        loading: "Removing education...",
        success: "Education removed",
        error: "Unable to remove education.",
      }
    );
  };

  // ==============================
  // EXPERIENCE FUNCTIONS
  // ==============================

  const handleExperienceChange = (e) => {
    const { name, value, type, checked } = e.target;

    setExperienceForm((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,

      ...(name === "currentlyWorking" && checked
        ? { endDate: "" }
        : {}),
    }));
  };

  const resetExperienceForm = () => {
    setExperienceForm({
      companyName: "",
      position: "",
      employementType: "Full-time",
      startDate: "",
      endDate: "",
      currentlyWorking: false,
      description: "",
    });

    setShowExperienceForm(false);
    setEditingExperienceIndex(null);
  };

  // Add or update experience
  const handleExperienceSubmit = async (e) => {
    e.preventDefault();

    if (
      !experienceForm.companyName.trim() ||
      !experienceForm.position.trim()
    ) {
      toast.error("Company name and position are required");
      return;
    }

    if (!experienceForm.startDate) {
      toast.error("Please select a start date");
      return;
    }

    if (
      !experienceForm.currentlyWorking &&
      experienceForm.endDate &&
      experienceForm.endDate < experienceForm.startDate
    ) {
      toast.error("End date cannot be before start date");
      return;
    }

    const newExperience = {
      ...experienceForm,
      companyName: experienceForm.companyName.trim(),
      position: experienceForm.position.trim(),
      endDate: experienceForm.currentlyWorking
        ? ""
        : experienceForm.endDate,
      description: experienceForm.description.trim(),
    };

    const isEditingItem = editingExperienceIndex !== null;
    const updatedExperience = isEditingItem
      ? experience.map((item, index) =>
          index === editingExperienceIndex ? newExperience : item
        )
      : [...experience, newExperience];

    const saved = await saveProfileSections(
      { experience: serializeExperience(updatedExperience) },
      {
        loading: isEditingItem ? "Updating experience..." : "Adding experience...",
        success: isEditingItem ? "Experience updated" : "Experience added",
        error: "Unable to save experience.",
      }
    );

    if (saved) {
      resetExperienceForm();
    }
  };

  // Edit experience
  const handleEditExperience = (index) => {
    const item = experience[index];

    setExperienceForm({
      companyName: item.companyName || "",
      position: item.position || "",
      employementType: item.employementType || "Full-time",
      startDate: formatDate(item.startDate),
      endDate: formatDate(item.endDate),
      currentlyWorking: item.currentlyWorking || false,
      description: item.description || "",
    });

    setEditingExperienceIndex(index);
    setShowExperienceForm(true);
  };

  // Delete experience
  const handleDeleteExperience = async (index) => {
    const updatedExperience = experience.filter((_, i) => i !== index);

    await saveProfileSections(
      { experience: serializeExperience(updatedExperience) },
      {
        loading: "Removing experience...",
        success: "Experience removed",
        error: "Unable to remove experience.",
      }
    );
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

        {/* PROFILE HEADER */}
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

        {/* MAIN PROFILE EDIT FORM */}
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

              <ImageUploadField
                label="Profile Image"
                value={formData.profileImage}
                onChange={(url) =>
                  setFormData((previous) => ({
                    ...previous,
                    profileImage: url,
                  }))
                }
                kind="profile"
                placeholder="Paste your profile image URL or upload"
                showPreview={false}
              />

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
                  ref={skillsInputRef}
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

        {/* ABOUT SECTION */}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">

          <h2 className="text-lg font-bold text-gray-900">
            About
          </h2>

          <p className="mt-3 whitespace-pre-wrap text-sm leading-7 text-gray-600">
            {profile?.about ||
              "Add information about yourself to introduce yourself to your network."}
          </p>

        </section>

        {/* EDUCATION SECTION */}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">

          <div className="flex items-center justify-between">

            <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
              <GraduationCap size={21} />
              Education
            </h2>

            <button
              type="button"
              onClick={() => {
                resetEducationForm();
                setShowEducationForm(true);
              }}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-50"
            >
              <Plus size={17} />
              Add
            </button>

          </div>

          {/* EDUCATION FORM */}
          {showEducationForm && (
            <form
              onSubmit={handleEducationSubmit}
              className="mt-5 space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-5"
            >

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Institution
                </label>

                <input
                  name="institution"
                  value={educationForm.institution}
                  onChange={handleEducationChange}
                  placeholder="College or University name"
                  required
                  className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Degree
                  </label>

                  <input
                    name="degree"
                    value={educationForm.degree}
                    onChange={handleEducationChange}
                    placeholder="e.g. B.Tech"
                    required
                    className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Field of Study
                  </label>

                  <input
                    name="fieldOfStudy"
                    value={educationForm.fieldOfStudy}
                    onChange={handleEducationChange}
                    placeholder="e.g. Computer Science"
                    className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

              </div>

              <div className="grid gap-4 sm:grid-cols-2">

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Start Date
                  </label>

                  <input
                    type="date"
                    name="startDate"
                    value={educationForm.startDate}
                    onChange={handleEducationChange}
                    max={educationForm.endDate || undefined}
                    className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    End Date
                  </label>

                  <input
                    type="date"
                    name="endDate"
                    value={educationForm.endDate}
                    onChange={handleEducationChange}
                    min={educationForm.startDate || undefined}
                    className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

              </div>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Description
                </label>

                <textarea
                  name="description"
                  value={educationForm.description}
                  onChange={handleEducationChange}
                  rows={3}
                  placeholder="Describe your studies or achievements..."
                  className="w-full resize-none rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex justify-end gap-3">

                <button
                  type="button"
                  onClick={resetEducationForm}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-600"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={savingSection}
                  className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {savingSection
                    ? "Saving..."
                    : editingEducationIndex !== null
                      ? "Update"
                      : "Add Education"}
                </button>

              </div>

            </form>
          )}

          {/* EDUCATION LIST */}
          <div className="mt-5 space-y-4">

            {education.length > 0 ? (
              education.map((item, index) => (
                <div
                  key={item._id || index}
                  className="flex justify-between gap-4 border-b border-gray-100 pb-4 last:border-0"
                >

                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {item.degree}
                    </h3>

                    <p className="text-sm text-gray-700">
                      {item.institution}
                    </p>

                    {item.fieldOfStudy && (
                      <p className="text-sm text-gray-500">
                        {item.fieldOfStudy}
                      </p>
                    )}

                    {(item.startDate || item.endDate) && (
                      <p className="mt-1 text-xs text-gray-400">
                        {item.startDate
                          ? new Date(item.startDate).getFullYear()
                          : ""}
                        {item.startDate && " - "}
                        {item.endDate
                          ? new Date(item.endDate).getFullYear()
                          : item.startDate
                            ? "Present"
                            : ""}
                      </p>
                    )}

                    {item.description && (
                      <p className="mt-2 whitespace-pre-wrap text-sm text-gray-600">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 gap-2">

                    <button
                      type="button"
                      onClick={() => handleEditEducation(index)}
                      className="h-fit rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                      title="Edit education"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteEducation(index)}
                      className="h-fit rounded-lg p-2 text-red-500 hover:bg-red-50"
                      title="Delete education"
                    >
                      <Trash2 size={17} />
                    </button>

                  </div>

                </div>
              ))
            ) : (
              <p className="py-4 text-sm text-gray-500">
                No education details added yet.
              </p>
            )}

          </div>

        </section>

        {/* EXPERIENCE SECTION */}
        <section className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">

          <div className="flex items-center justify-between">

            <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
              <BriefcaseBusiness size={21} />
              Experience
            </h2>

            <button
              type="button"
              onClick={() => {
                resetExperienceForm();
                setShowExperienceForm(true);
              }}
              className="flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-semibold text-blue-600 hover:bg-blue-50"
            >
              <Plus size={17} />
              Add
            </button>

          </div>

          {/* EXPERIENCE FORM */}
          {showExperienceForm && (
            <form
              onSubmit={handleExperienceSubmit}
              className="mt-5 space-y-4 rounded-xl border border-gray-200 bg-gray-50 p-5"
            >

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Company Name
                </label>

                <input
                  name="companyName"
                  value={experienceForm.companyName}
                  onChange={handleExperienceChange}
                  placeholder="Enter company name"
                  required
                  className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="grid gap-4 sm:grid-cols-2">

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Job Title
                  </label>

                  <input
                    name="position"
                    value={experienceForm.position}
                    onChange={handleExperienceChange}
                    placeholder="e.g. MERN Stack Developer"
                    required
                    className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Employment Type
                  </label>

                  <select
                    name="employementType"
                    value={experienceForm.employementType}
                    onChange={handleExperienceChange}
                    className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                  >
                    <option value="Full-time">Full-time</option>
                    <option value="Part-time">Part-time</option>
                    <option value="Internship">Internship</option>
                    <option value="Contract">Contract</option>
                    <option value="Freelance">Freelance</option>
                  </select>
                </div>

              </div>

              <div className="grid gap-4 sm:grid-cols-2">

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    Start Date
                  </label>

                  <input
                    type="date"
                    name="startDate"
                    value={experienceForm.startDate}
                    onChange={handleExperienceChange}
                    required
                    max={new Date().toISOString().slice(0, 10)}
                    className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-gray-700">
                    End Date
                  </label>

                  <input
                    type="date"
                    name="endDate"
                    value={experienceForm.endDate}
                    onChange={handleExperienceChange}
                    disabled={experienceForm.currentlyWorking}
                    min={experienceForm.startDate || undefined}
                    max={new Date().toISOString().slice(0, 10)}
                    className="w-full rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500 disabled:bg-gray-100"
                  />
                </div>

              </div>

              <label className="flex items-center gap-2 text-sm text-gray-700">

                <input
                  type="checkbox"
                  name="currentlyWorking"
                  checked={experienceForm.currentlyWorking}
                  onChange={handleExperienceChange}
                  className="h-4 w-4 accent-blue-600"
                />

                I currently work here

              </label>

              <div>
                <label className="mb-2 block text-sm font-semibold text-gray-700">
                  Description
                </label>

                <textarea
                  name="description"
                  value={experienceForm.description}
                  onChange={handleExperienceChange}
                  rows={3}
                  placeholder="Describe your responsibilities and achievements..."
                  className="w-full resize-none rounded-lg border border-gray-200 bg-white px-4 py-3 text-sm outline-none focus:border-blue-500"
                />
              </div>

              <div className="flex justify-end gap-3">

                <button
                  type="button"
                  onClick={resetExperienceForm}
                  className="rounded-lg border border-gray-200 bg-white px-4 py-2 text-sm font-semibold text-gray-600"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={savingSection}
                  className="rounded-lg bg-blue-600 px-5 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
                >
                  {savingSection
                    ? "Saving..."
                    : editingExperienceIndex !== null
                      ? "Update"
                      : "Add Experience"}
                </button>

              </div>

            </form>
          )}

          {/* EXPERIENCE LIST */}
          <div className="mt-5 space-y-4">

            {experience.length > 0 ? (
              experience.map((item, index) => (
                <div
                  key={item._id || index}
                  className="flex justify-between gap-4 border-b border-gray-100 pb-4 last:border-0"
                >

                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {item.position}
                    </h3>

                    <p className="text-sm text-gray-700">
                      {item.companyName}
                    </p>

                    <p className="mt-1 text-xs text-gray-400">
                      {item.employementType}
                      {" · "}
                      {item.startDate
                        ? new Date(item.startDate).getFullYear()
                        : ""}
                      {" - "}
                      {item.currentlyWorking
                        ? "Present"
                        : item.endDate
                          ? new Date(item.endDate).getFullYear()
                          : ""}
                    </p>

                    {item.description && (
                      <p className="mt-2 whitespace-pre-wrap text-sm text-gray-600">
                        {item.description}
                      </p>
                    )}
                  </div>

                  <div className="flex shrink-0 gap-2">

                    <button
                      type="button"
                      onClick={() => handleEditExperience(index)}
                      className="h-fit rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                      title="Edit experience"
                    >
                      <Pencil size={17} />
                    </button>

                    <button
                      type="button"
                      onClick={() => handleDeleteExperience(index)}
                      className="h-fit rounded-lg p-2 text-red-500 hover:bg-red-50"
                      title="Delete experience"
                    >
                      <Trash2 size={17} />
                    </button>

                  </div>

                </div>
              ))
            ) : (
              <p className="py-4 text-sm text-gray-500">
                No experience details added yet.
              </p>
            )}

          </div>

        </section>

        {/* SKILLS SECTION */}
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
