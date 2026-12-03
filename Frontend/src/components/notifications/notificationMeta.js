import {
  BriefcaseBusiness,
  CheckCircle2,
  Heart,
  MessageSquare,
  UserCheck,
  UserPlus,
} from "lucide-react";

const TYPE_META = {
  like: {
    icon: Heart,
    badgeClass: "bg-rose-50 text-rose-600",
    label: "Post like",
  },
  comment: {
    icon: MessageSquare,
    badgeClass: "bg-blue-50 text-blue-600",
    label: "Comment",
  },
  connection_request: {
    icon: UserPlus,
    badgeClass: "bg-indigo-50 text-indigo-600",
    label: "Connection request",
  },
  connection_accepted: {
    icon: UserCheck,
    badgeClass: "bg-emerald-50 text-emerald-600",
    label: "Connected",
  },
  job_applied: {
    icon: BriefcaseBusiness,
    badgeClass: "bg-amber-50 text-amber-600",
    label: "Job application",
  },
  application_status: {
    icon: CheckCircle2,
    badgeClass: "bg-emerald-50 text-emerald-600",
    label: "Application update",
  },
};

export function getNotificationMeta(type) {
  return (
    TYPE_META[type] || {
      icon: CheckCircle2,
      badgeClass: "bg-gray-100 text-gray-600",
      label: "Notification",
    }
  );
}

export function formatTimeAgo(dateValue) {
  if (!dateValue) return "";
  const diffSeconds = Math.max(
    0,
    Math.floor((Date.now() - new Date(dateValue).getTime()) / 1000)
  );

  if (diffSeconds < 60) return "Just now";
  const diffMinutes = Math.floor(diffSeconds / 60);
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  const diffDays = Math.floor(diffHours / 24);
  if (diffDays < 7) return `${diffDays}d ago`;

  return new Date(dateValue).toLocaleDateString();
}
