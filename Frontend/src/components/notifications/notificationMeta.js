import {
  BadgeCheck,
  BriefcaseBusiness,
  CheckCircle2,
  FileText,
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
  company_verification: {
    icon: BadgeCheck,
    badgeClass: "bg-blue-50 text-blue-600",
    label: "Company verification",
  },
  post_created: {
    icon: FileText,
    badgeClass: "bg-indigo-50 text-indigo-600",
    label: "New post",
  },
  job_created: {
    icon: BriefcaseBusiness,
    badgeClass: "bg-emerald-50 text-emerald-600",
    label: "New job post",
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

export function getNotificationTarget(item, userRole) {
  const defaultPath = userRole === "admin" ? "/admin/home" : "/feed";
  if (!item) return defaultPath;

  if (
    userRole !== "admin" &&
    (item.type === "connection_request" ||
      item.type === "connection_accepted")
  ) {
    const actorId =
      typeof item.actor === "object" && item.actor?._id
        ? item.actor._id
        : item.actor;

    if (actorId) {
      return `/profile/${encodeURIComponent(actorId)}`;
    }
  }

  if (
    userRole !== "admin" &&
    (item.type === "comment" ||
      item.type === "like" ||
      item.entityType === "post") &&
    item.entityId
  ) {
    const postId =
      typeof item.entityId === "object" && item.entityId?._id
        ? item.entityId._id
        : item.entityId;

    if (postId) {
      return item.type === "comment"
        ? `/feed?postId=${encodeURIComponent(postId)}&openComments=true`
        : `/feed?postId=${encodeURIComponent(postId)}`;
    }
  }

  if (userRole === "admin") {
    if (item.type === "post_created" || item.link === "/feed") {
      return "/admin?tab=posts";
    }
    if (item.type === "job_created" || item.entityType === "job") {
      return item.link || "/admin?tab=jobs";
    }
  }

  return item.link || defaultPath;
}
