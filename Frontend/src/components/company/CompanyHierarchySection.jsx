import { Link } from "react-router-dom";
import { Building2, Crown, GitBranch, MapPin, Network } from "lucide-react";

import UserAvatar from "../common/UserAvatar";
import VerifiedBadge from "../common/VerifiedBadge";

export function CompanyHierarchyBadge({ hierarchy }) {
  if (!hierarchy) return null;

  if (hierarchy.hierarchyRole === "Branch" && hierarchy.parentCompany) {
    return (
      <Link
        to={`/profile/${hierarchy.parentCompany.userId}`}
        className="inline-flex items-center gap-1.5 rounded-full border border-indigo-200 bg-indigo-50 px-2.5 py-0.5 text-xs font-semibold text-indigo-700 transition hover:bg-indigo-100"
      >
        <GitBranch size={12} />
        <span>Branch</span>
        <span className="text-indigo-400">•</span>
        <span>Parent: {hierarchy.parentCompany.companyName}</span>
      </Link>
    );
  }

  if (hierarchy.hierarchyRole === "Parent Company") {
    const branchCount =
      (hierarchy.linkedBranches?.length || 0) +
      (hierarchy.officeBranches?.filter((b) => !b.isMainBranch).length || 0);

    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-2.5 py-0.5 text-xs font-semibold text-blue-700">
        <Network size={12} />
        <span>Parent Company</span>
        {branchCount > 0 && (
          <span className="rounded-full bg-blue-600 px-1.5 py-0.2 text-[10px] font-bold text-white">
            {branchCount} {branchCount === 1 ? "Branch" : "Branches"}
          </span>
        )}
      </span>
    );
  }

  return null;
}

function CompanyHierarchySection({ hierarchy, companyName }) {
  const parentCompany = hierarchy?.parentCompany || null;
  const linkedBranches = hierarchy?.linkedBranches || [];
  const officeBranches = hierarchy?.officeBranches || [];

  const hasContent =
    Boolean(parentCompany) ||
    linkedBranches.length > 0 ||
    officeBranches.length > 0;

  if (!hasContent) return null;

  return (
    <section className="rounded-2xl border border-gray-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-bold text-gray-900">
          <Network size={20} className="text-blue-600" />
          Parent Company &amp; Branches
        </h2>

        {hierarchy?.hierarchyRole && (
          <span
            className={`rounded-full px-3 py-1 text-xs font-semibold ${
              hierarchy.hierarchyRole === "Parent Company"
                ? "bg-blue-50 text-blue-700"
                : "bg-indigo-50 text-indigo-700"
            }`}
          >
            {hierarchy.hierarchyRole === "Parent Company"
              ? "Main Branch (Parent Company)"
              : "Branch Office"}
          </span>
        )}
      </div>

      {/* Linked Parent Company Card (when viewing a Branch account) */}
      {parentCompany && (
        <div className="mt-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Parent Company
          </p>
          <Link
            to={`/profile/${parentCompany.userId}`}
            className="flex items-center justify-between gap-4 rounded-xl border border-blue-200 bg-blue-50/40 p-4 transition hover:border-blue-300 hover:bg-blue-50/80"
          >
            <div className="flex min-w-0 items-center gap-3.5">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-blue-100 text-base font-bold text-blue-700">
                <UserAvatar
                  src={parentCompany.logo}
                  name={parentCompany.companyName}
                  role="company"
                  fallbackIconSize={20}
                />
              </div>

              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="truncate text-sm font-bold text-gray-900">
                    {parentCompany.companyName}
                  </span>
                  <VerifiedBadge verified={Boolean(parentCompany.isVerified)} />
                  <span className="inline-flex items-center gap-1 rounded-full bg-blue-600 px-2 py-0.5 text-[10px] font-bold text-white">
                    <Crown size={10} />
                    Parent Company
                  </span>
                </div>

                <p className="mt-0.5 truncate text-xs text-gray-500">
                  {[parentCompany.industry, parentCompany.location]
                    .filter(Boolean)
                    .join(" • ") || "Main Headquarters"}
                </p>
              </div>
            </div>

            <span className="shrink-0 text-xs font-semibold text-blue-600">
              View Parent &rarr;
            </span>
          </Link>
        </div>
      )}

      {/* Linked Subsidiary Branch Accounts */}
      {linkedBranches.length > 0 && (
        <div className="mt-5">
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Affiliated Branches ({linkedBranches.length})
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {linkedBranches.map((branch) => (
              <Link
                key={branch.userId}
                to={`/profile/${branch.userId}`}
                className="flex items-center gap-3 rounded-xl border border-gray-200 bg-gray-50/60 p-3.5 transition hover:border-blue-300 hover:bg-blue-50/40"
              >
                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-indigo-50 text-sm font-bold text-indigo-700">
                  <UserAvatar
                    src={branch.logo}
                    name={branch.companyName}
                    role="company"
                    fallbackIconSize={18}
                  />
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate text-sm font-semibold text-gray-900">
                      {branch.companyName}
                    </span>
                    <VerifiedBadge verified={Boolean(branch.isVerified)} />
                    <span className="inline-flex items-center gap-1 rounded-full bg-slate-200 px-2 py-0.5 text-[10px] font-semibold text-slate-700">
                      <GitBranch size={10} />
                      Branch
                    </span>
                  </div>
                  <p className="mt-0.5 truncate text-xs text-gray-500">
                    {[branch.industry, branch.location]
                      .filter(Boolean)
                      .join(" • ") || "Branch location"}
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}

      {/* In-Profile Office Branches (Main marked Parent Company, others marked Branch) */}
      {officeBranches.length > 0 && (
        <div className="mt-5">
          <p className="mb-2.5 text-xs font-semibold uppercase tracking-wider text-gray-400">
            Office Branches ({officeBranches.length})
          </p>
          <div className="grid gap-3 sm:grid-cols-2">
            {officeBranches.map((branch, index) => (
              <div
                key={branch._id || `${branch.branchName}-${index}`}
                className={`flex items-start justify-between gap-3 rounded-xl border p-3.5 ${
                  branch.isMainBranch
                    ? "border-blue-200 bg-blue-50/50"
                    : "border-gray-200 bg-gray-50/70"
                }`}
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <Building2
                      size={14}
                      className={
                        branch.isMainBranch ? "text-blue-600" : "text-gray-500"
                      }
                    />
                    <span className="text-sm font-semibold text-gray-900">
                      {branch.branchName}
                    </span>
                  </div>

                  {branch.location && (
                    <p className="mt-1 flex items-center gap-1 text-xs text-gray-500">
                      <MapPin size={12} className="shrink-0" />
                      <span>{branch.location}</span>
                    </p>
                  )}
                </div>

                {branch.isMainBranch ? (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-blue-600 px-2.5 py-0.5 text-[11px] font-bold text-white">
                    <Crown size={11} />
                    Parent Company
                  </span>
                ) : (
                  <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-200 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                    <GitBranch size={11} />
                    Branch
                  </span>
                )}
              </div>
            ))}
          </div>

          {!parentCompany && !officeBranches.some((b) => b.isMainBranch) && companyName && (
            <p className="mt-2.5 text-xs text-gray-400">
              Tip: Edit your profile to mark your main office as the{" "}
              <strong className="text-gray-600">Parent Company</strong> branch.
            </p>
          )}
        </div>
      )}
    </section>
  );
}

export default CompanyHierarchySection;
