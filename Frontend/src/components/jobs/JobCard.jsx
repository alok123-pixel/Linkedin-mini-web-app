import {
  BriefcaseBusiness,
  Building2,
  Calendar,
  CheckCircle2,
  Clock,
  IndianRupee,
  MapPin,
  Pencil,
  Trash2,
  Users,
} from "lucide-react";
import VerifiedBadge from "../common/VerifiedBadge";

const STATUS_BADGE_STYLES = {
  active: "bg-emerald-50 text-emerald-700",
  draft: "bg-amber-50 text-amber-700",
  closed: "bg-gray-100 text-gray-600",
  restricted: "bg-red-50 text-red-600",
};

const APPLICATION_BADGE_STYLES = {
  pending: "bg-amber-50 text-amber-700",
  reviewed: "bg-blue-50 text-blue-700",
  shortlisted: "bg-indigo-50 text-indigo-700",
  accepted: "bg-emerald-50 text-emerald-700",
  rejected: "bg-red-50 text-red-600",
};

function formatSalary(salary) {
  if (!salary || (salary.min == null && salary.max == null)) return null;
  const currency = salary.currency || "INR";
  if (salary.min != null && salary.max != null) {
    return `${currency} ${salary.min.toLocaleString()} - ${salary.max.toLocaleString()}`;
  }
  if (salary.min != null) return `From ${currency} ${salary.min.toLocaleString()}`;
  return `Up to ${currency} ${salary.max.toLocaleString()}`;
}

function formatExperience(experience) {
  if (!experience || (experience.min == null && experience.max == null)) {
    return null;
  }
  if (experience.min != null && experience.max != null) {
    return `${experience.min}-${experience.max} yrs`;
  }
  if (experience.min != null) return `${experience.min}+ yrs`;
  return `Up to ${experience.max} yrs`;
}

function JobCard({
  job,
  isCompanyOwner = false,
  isCandidate = false,
  onApply,
  onEdit,
  onDelete,
  onViewApplicants,
}) {
  const companyName =
    job.companyProfile?.companyName || job.company?.name || "Company";
  const salaryLabel = formatSalary(job.salary);
  const experienceLabel = formatExperience(job.experience);
  const deadlinePassed =
    job.applicationDeadline &&
    new Date(job.applicationDeadline) < new Date();

  return (
    <article className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm transition hover:border-blue-200">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-blue-50 text-blue-600">
            {job.companyProfile?.logo ? (
              <img
                src={job.companyProfile.logo}
                alt={companyName}
                className="h-full w-full object-cover"
              />
            ) : (
              <Building2 size={22} />
            )}
          </div>

          <div>
            <h3 className="text-lg font-bold text-gray-900">{job.title}</h3>
            <div className="flex items-center gap-1.5">
              <p className="text-sm font-medium text-gray-600">{companyName}</p>
              <VerifiedBadge verified={Boolean(job.companyVerified)} />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {job.department && (
            <span className="rounded-full bg-indigo-50 px-3 py-1 text-xs font-semibold text-indigo-700">
              {job.department}
            </span>
          )}

          <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold capitalize text-blue-700">
            {job.employmentType}
          </span>

          {isCompanyOwner && !job.companyVerified && (
            <span className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-700">
              Hidden until verified
            </span>
          )}

          {isCompanyOwner && (
            <span
              className={`rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                STATUS_BADGE_STYLES[job.status] || "bg-gray-100 text-gray-600"
              }`}
            >
              {job.status}
            </span>
          )}

          {isCandidate && job.hasApplied && (
            <span
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1 text-xs font-semibold capitalize ${
                APPLICATION_BADGE_STYLES[job.applicationStatus] ||
                "bg-blue-50 text-blue-700"
              }`}
            >
              <CheckCircle2 size={13} />
              Applied ({job.applicationStatus})
            </span>
          )}
        </div>
      </div>

      {/* Metadata */}
      <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-gray-500">
        <span className="flex items-center gap-1.5">
          <MapPin size={14} />
          {job.location}
        </span>

        {experienceLabel && (
          <span className="flex items-center gap-1.5">
            <BriefcaseBusiness size={14} />
            {experienceLabel}
          </span>
        )}

        {salaryLabel && (
          <span className="flex items-center gap-1.5">
            <IndianRupee size={14} />
            {salaryLabel}
          </span>
        )}

        <span className="flex items-center gap-1.5">
          <Users size={14} />
          {job.openings || 1} opening{job.openings > 1 ? "s" : ""} ·{" "}
          {job.applicantsCount || 0} applicant
          {job.applicantsCount === 1 ? "" : "s"}
        </span>

        {job.applicationDeadline && (
          <span className="flex items-center gap-1.5">
            <Calendar size={14} />
            Deadline: {new Date(job.applicationDeadline).toLocaleDateString()}
          </span>
        )}
      </div>

      <p className="mt-4 whitespace-pre-wrap text-sm leading-relaxed text-gray-600">
        {job.description}
      </p>

      {/* Skills */}
      {job.skills?.length > 0 && (
        <div className="mt-4 flex flex-wrap gap-2">
          {job.skills.map((skill, index) => (
            <span
              key={`${skill}-${index}`}
              className="rounded-full bg-gray-100 px-3 py-1 text-xs font-medium text-gray-700"
            >
              {skill}
            </span>
          ))}
        </div>
      )}

      {/* Footer Actions */}
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-gray-100 pt-4">
        <span className="flex items-center gap-1.5 text-xs text-gray-400">
          <Clock size={13} />
          Posted {new Date(job.createdAt).toLocaleDateString()}
        </span>

        <div className="flex flex-wrap items-center gap-2">
          {isCandidate && !job.hasApplied && (
            <button
              type="button"
              disabled={deadlinePassed}
              onClick={() => onApply(job)}
              className="rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:opacity-50"
            >
              {deadlinePassed ? "Deadline Passed" : "Apply Now"}
            </button>
          )}

          {isCompanyOwner && (
            <>
              <button
                type="button"
                onClick={() => onViewApplicants(job)}
                className="flex items-center gap-1.5 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
              >
                <Users size={15} />
                Applicants ({job.applicantsCount || 0})
              </button>

              {job.status !== "restricted" && (
                <button
                  type="button"
                  onClick={() => onEdit(job)}
                  className="flex items-center gap-1.5 rounded-xl border border-gray-200 px-3.5 py-2 text-xs font-semibold text-gray-700 hover:bg-gray-50"
                >
                  <Pencil size={14} />
                  Edit
                </button>
              )}

              <button
                type="button"
                onClick={() => onDelete(job._id)}
                className="flex items-center gap-1.5 rounded-xl border border-red-200 px-3.5 py-2 text-xs font-semibold text-red-600 hover:bg-red-50"
              >
                <Trash2 size={14} />
                Delete
              </button>
            </>
          )}
        </div>
      </div>
    </article>
  );
}

export default JobCard;
