import { useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import toast from "react-hot-toast";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Download,
  Mail,
  Share2,
  Sparkles,
} from "lucide-react";

import Navbar from "../../components/layout/Navbar";
import Loader from "../../components/resume/Loader";
import TemplateSelector from "../../components/resume/TemplateSelector";
import ColorPicker from "../../components/resume/ColorPicker";
import PersonalInfoForm from "../../components/resume/PersonalInfoForm";
import ProfessionalSummaryForm from "../../components/resume/ProfessionalSummaryForm";
import ExperienceForm from "../../components/resume/ExperienceForm";
import EducationForm from "../../components/resume/EducationForm";
import ProjectForm from "../../components/resume/ProjectForm";
import SkillsForm from "../../components/resume/SkillsForm";
import ResumePreview from "../../components/resume/ResumePreview";
import SendResumeEmailModal from "../../components/resume/SendResumeEmailModal";
import api from "../../services/api";
import { useAuth } from "../../context/authContextObject";

const SECTIONS = [
  { id: "personal", name: "Personal Info" },
  { id: "summary", name: "Summary" },
  { id: "experience", name: "Experience" },
  { id: "education", name: "Education" },
  { id: "projects", name: "Projects" },
  { id: "skills", name: "Skills" },
];

function createEmptyResume(user) {
  return {
    title: "Untitled Resume",
    template: "classic",
    templateLayout: "classic",
    accentColor: "#3B82F6",
    professional_summary: "",
    skills: [],
    personal_info: {
      full_name: user?.name || "",
      profession: "",
      email: user?.email || "",
      phone: "",
      location: "",
      linkedin: "",
      website: "",
      image: "",
    },
    experience: [],
    project: [],
    education: [],
  };
}

function normalizeResume(resume, user) {
  const base = createEmptyResume(user);
  return {
    ...base,
    ...resume,
    personal_info: {
      ...base.personal_info,
      ...(resume?.personal_info || {}),
      website: resume?.personal_info?.website?.trim() || "",
    },
    skills: Array.isArray(resume?.skills) ? resume.skills : [],
    experience: Array.isArray(resume?.experience) ? resume.experience : [],
    project: Array.isArray(resume?.project) ? resume.project : [],
    education: Array.isArray(resume?.education) ? resume.education : [],
  };
}

function toMonthString(dateValue) {
  if (!dateValue) return "";
  const parsed = new Date(dateValue);
  if (Number.isNaN(parsed.getTime())) return "";
  return parsed.toISOString().slice(0, 7);
}

function ResumeBuilder() {
  const { id } = useParams();
  const { user } = useAuth();

  const [resumeData, setResumeData] = useState(() => createEmptyResume(user));
  const [activeSectionIndex, setActiveSectionIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showEmailModal, setShowEmailModal] = useState(false);

  const currentSection = SECTIONS[activeSectionIndex];

  useEffect(() => {
    let ignore = false;

    const loadResume = async () => {
      try {
        if (!id) {
          if (!ignore) setLoading(false);
          return;
        }

        const response = await api.get(`/resumes/${id}`);
        if (!ignore && response.data.resume) {
          setResumeData(normalizeResume(response.data.resume, user));
        }
      } catch (error) {
        if (!ignore) {
          toast.error(
            error.response?.data?.message || "Unable to load resume."
          );
        }
      } finally {
        if (!ignore) setLoading(false);
      }
    };

    loadResume();
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const saveResume = async () => {
    try {
      setSaving(true);
      const isUpdating = Boolean(resumeData._id);

      const request = isUpdating
        ? api.put(`/resumes/${resumeData._id}`, resumeData)
        : api.post("/resumes", resumeData);

      const response = await toast.promise(request, {
        loading: "Saving changes...",
        success: "Saved successfully",
        error: (error) =>
          error.response?.data?.message || "Unable to save resume.",
      });

      const saved = response.data.resume;
      if (saved) {
        setResumeData(normalizeResume(saved, user));
      }
    } catch (error) {
      console.error("Save resume error:", error);
    } finally {
      setSaving(false);
    }
  };

  const handleShare = async () => {
    if (!resumeData._id) {
      toast.error("Please save your resume first to get a share link.");
      return;
    }

    const shareUrl = `${window.location.origin}/resumes/${resumeData._id}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      toast.success("Share link copied!");
    } catch {
      toast.error("Unable to copy link.");
    }
  };

  const handleImportProfile = async () => {
    try {
      const response = await api.get("/candidates/me");
      const profile =
        response.data.profile ||
        response.data.candidateProfile ||
        response.data;

      setResumeData((prev) => ({
        ...prev,
        professional_summary: profile.about || prev.professional_summary,
        skills:
          Array.isArray(profile.skills) && profile.skills.length > 0
            ? profile.skills
            : prev.skills,
        personal_info: {
          ...prev.personal_info,
          full_name: user?.name || prev.personal_info.full_name,
          profession: profile.headline || prev.personal_info.profession,
          email: user?.email || prev.personal_info.email,
          location: profile.location || prev.personal_info.location,
          image: profile.profileImage || prev.personal_info.image,
        },
        experience: Array.isArray(profile.experience)
          ? profile.experience.map((exp) => ({
              company: exp.companyName || "",
              position: exp.position || "",
              start_date: toMonthString(exp.startDate),
              end_date: toMonthString(exp.endDate),
              is_current: Boolean(exp.currentlyWorking),
              description: exp.description || "",
            }))
          : prev.experience,
        education: Array.isArray(profile.education)
          ? profile.education.map((edu) => ({
              institution: edu.institution || "",
              degree: edu.degree || "",
              field: edu.fieldOfStudy || "",
              graduation_date: toMonthString(edu.endDate),
              gpa: "",
            }))
          : prev.education,
      }));

      toast.success("Imported details from your Candidate Profile");
    } catch {
      toast.error("Create your Candidate Profile first to import details.");
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-[#f3f5f8]">
        <Navbar />
        <Loader />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f3f5f8] print:bg-white">
      <div className="print:hidden">
        <Navbar />
      </div>

      <main className="mx-auto max-w-7xl px-4 py-6 print:max-w-none print:p-0">
        {/* Aligned Top Header Row */}
        <div className="mb-5 flex flex-col justify-between gap-3 print:hidden sm:flex-row sm:items-center">
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/resume-builder"
              className="inline-flex items-center gap-1.5 text-sm font-medium text-gray-500 transition hover:text-gray-800"
            >
              <ArrowLeft className="size-4" />
              Back to Dashboard
            </Link>

            <button
              type="button"
              onClick={handleImportProfile}
              className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
            >
              <Sparkles className="size-3.5" />
              Import from Profile
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-2 self-end sm:self-auto">
            <button
              type="button"
              onClick={handleShare}
              className="flex items-center gap-2 rounded-lg bg-gradient-to-br from-blue-50 to-blue-100 px-4 py-2 text-xs font-medium text-blue-600 ring-blue-300 transition-colors hover:ring"
            >
              <Share2 className="size-4" />
              Share
            </button>

            <button
              type="button"
              onClick={() => {
                if (!resumeData._id) {
                  toast.error(
                    "Please save your resume first to send it via email."
                  );
                  return;
                }
                setShowEmailModal(true);
              }}
              className="flex items-center gap-2 rounded-lg bg-gradient-to-br from-emerald-50 to-emerald-100 px-4 py-2 text-xs font-medium text-emerald-700 ring-emerald-300 transition-colors hover:ring"
            >
              <Mail className="size-4" />
              Send Email
            </button>

            <button
              type="button"
              onClick={() => window.print()}
              className="flex items-center gap-2 rounded-lg bg-gradient-to-br from-indigo-50 to-blue-100 px-5 py-2 text-xs font-medium text-indigo-700 ring-indigo-300 transition-colors hover:ring"
            >
              <Download className="size-4" />
              Download
            </button>
          </div>
        </div>

        {/* Two-Column Builder + Preview (Top-Aligned) */}
        <div className="grid items-start gap-6 lg:grid-cols-12">
          {/* LEFT PANEL - FORM */}
          <div className="min-w-0 print:hidden lg:col-span-5">
            <div className="relative rounded-xl border border-gray-200 bg-white p-6 shadow-sm">
              {/* Top Progress Bar */}
              <div className="absolute inset-x-0 top-0 h-1 overflow-hidden rounded-t-xl bg-gray-100">
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-indigo-600 transition-all duration-500"
                  style={{
                    width: `${
                      ((activeSectionIndex + 1) * 100) / SECTIONS.length
                    }%`,
                  }}
                />
              </div>

              {/* Section Navigation Header */}
              <div className="mb-6 flex items-center justify-between border-b border-gray-200 pb-4 pt-1">
                <div className="flex items-center gap-2">
                  <TemplateSelector
                    selectedTemplate={resumeData.template}
                    onChange={(selected) =>
                      setResumeData((prev) => ({
                        ...prev,
                        template: selected.slug,
                        templateLayout: selected.layoutType,
                      }))
                    }
                  />

                  <ColorPicker
                    selectedColor={resumeData.accentColor}
                    onChange={(accentColor) =>
                      setResumeData((prev) => ({ ...prev, accentColor }))
                    }
                  />
                </div>

                <div className="flex items-center gap-1">
                  {activeSectionIndex > 0 && (
                    <button
                      type="button"
                      onClick={() =>
                        setActiveSectionIndex((prev) => Math.max(prev - 1, 0))
                      }
                      className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-medium text-gray-600 transition hover:bg-gray-100"
                    >
                      <ChevronLeft className="size-4" />
                      Previous
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setActiveSectionIndex((prev) =>
                        Math.min(prev + 1, SECTIONS.length - 1)
                      )
                    }
                    disabled={activeSectionIndex === SECTIONS.length - 1}
                    className="flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-sm font-medium text-gray-600 transition hover:bg-gray-100 disabled:opacity-40"
                  >
                    Next
                    <ChevronRight className="size-4" />
                  </button>
                </div>
              </div>

              {/* Active Form Step */}
              <div className="space-y-6">
                {currentSection.id === "personal" && (
                  <PersonalInfoForm
                    data={resumeData.personal_info}
                    onChange={(personal_info) =>
                      setResumeData((prev) => ({ ...prev, personal_info }))
                    }
                  />
                )}

                {currentSection.id === "summary" && (
                  <ProfessionalSummaryForm
                    data={resumeData.professional_summary}
                    onChange={(professional_summary) =>
                      setResumeData((prev) => ({
                        ...prev,
                        professional_summary,
                      }))
                    }
                    setResumeData={setResumeData}
                  />
                )}

                {currentSection.id === "experience" && (
                  <ExperienceForm
                    data={resumeData.experience}
                    onChange={(experience) =>
                      setResumeData((prev) => ({ ...prev, experience }))
                    }
                  />
                )}

                {currentSection.id === "education" && (
                  <EducationForm
                    data={resumeData.education}
                    onChange={(education) =>
                      setResumeData((prev) => ({ ...prev, education }))
                    }
                  />
                )}

                {currentSection.id === "projects" && (
                  <ProjectForm
                    data={resumeData.project}
                    onChange={(project) =>
                      setResumeData((prev) => ({ ...prev, project }))
                    }
                  />
                )}

                {currentSection.id === "skills" && (
                  <SkillsForm
                    data={resumeData.skills}
                    onChange={(skills) =>
                      setResumeData((prev) => ({ ...prev, skills }))
                    }
                  />
                )}
              </div>

              {/* Save Changes Button */}
              <button
                type="button"
                disabled={saving}
                onClick={saveResume}
                className="mt-6 rounded-lg border border-indigo-400 bg-white px-6 py-2 text-sm font-medium text-indigo-600 transition-colors hover:bg-indigo-50 disabled:opacity-50"
              >
                {saving ? "Saving..." : "Save Changes"}
              </button>
            </div>
          </div>

          {/* RIGHT PANEL - PREVIEW */}
          <div className="min-w-0 lg:col-span-7 print:col-span-12">
            <ResumePreview
              data={resumeData}
              template={resumeData.template}
              templateLayout={resumeData.templateLayout}
              accentColor={resumeData.accentColor}
            />
          </div>
        </div>
      </main>

      {showEmailModal && (
        <SendResumeEmailModal
          resume={resumeData}
          senderName={user?.name}
          onClose={() => setShowEmailModal(false)}
        />
      )}
    </div>
  );
}

export default ResumeBuilder;
