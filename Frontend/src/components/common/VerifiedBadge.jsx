import { BadgeCheck, Clock } from "lucide-react";

/**
 * Displays a verification badge for admin-verified companies.
 */
function VerifiedBadge({ verified, variant = "icon", showPending = false }) {
  if (!verified) {
    if (!showPending) return null;
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2.5 py-0.5 text-[11px] font-semibold text-amber-700">
        <Clock size={12} />
        Pending Verification
      </span>
    );
  }

  if (variant === "pill") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-blue-50 px-2.5 py-0.5 text-[11px] font-semibold text-blue-700">
        <BadgeCheck size={13} className="text-blue-600" />
        Verified Company
      </span>
    );
  }

  return (
    <span
      title="Verified Company"
      aria-label="Verified Company"
      className="inline-flex shrink-0 items-center text-blue-600"
    >
      <BadgeCheck size={16} />
    </span>
  );
}

export default VerifiedBadge;
