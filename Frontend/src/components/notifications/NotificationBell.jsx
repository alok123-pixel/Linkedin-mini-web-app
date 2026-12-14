import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Bell, CheckCheck, Loader2 } from "lucide-react";
import toast from "react-hot-toast";

import { useAuth } from "../../context/authContextObject";
import { useNotifications } from "../../context/notificationContextObject";
import {
  formatTimeAgo,
  getNotificationMeta,
  getNotificationTarget,
} from "./notificationMeta";

function NotificationBell() {
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);
  const navigate = useNavigate();
  const { user } = useAuth();

  const {
    notifications,
    unreadCount,
    loading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotifications();

  useEffect(() => {
    if (!open) return undefined;

    const handleClickOutside = (event) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target)
      ) {
        setOpen(false);
      }
    };

    const handleEscape = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [open]);

  const handleToggle = async () => {
    const nextOpen = !open;
    setOpen(nextOpen);

    if (nextOpen) {
      try {
        await fetchNotifications({ limit: 8 });
      } catch {
        toast.error("Unable to load notifications.");
      }
    }
  };

  const handleItemClick = async (item) => {
    setOpen(false);
    try {
      if (!item.isRead) {
        await markAsRead(item._id);
      }
    } catch {
      // Ignore read failure during navigation
    }
    navigate(getNotificationTarget(item, user?.role));
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead();
      toast.success("All notifications marked as read");
    } catch {
      toast.error("Failed to mark notifications as read");
    }
  };

  const recentNotifications = notifications.slice(0, 8);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={handleToggle}
        aria-label="Notifications"
        aria-expanded={open}
        className="relative flex h-9 w-9 items-center justify-center rounded-full text-gray-600 transition hover:bg-gray-100 hover:text-blue-600"
      >
        <Bell size={19} />
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-[16px] items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold leading-none text-white ring-2 ring-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-xl sm:w-96">
          {/* Header */}
          <div className="flex items-center justify-between border-b border-gray-100 px-4 py-3">
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-gray-900">Notifications</h3>
              {unreadCount > 0 && (
                <span className="rounded-full bg-blue-50 px-2 py-0.5 text-xs font-semibold text-blue-600">
                  {unreadCount} new
                </span>
              )}
            </div>

            {unreadCount > 0 && (
              <button
                type="button"
                onClick={handleMarkAllRead}
                className="flex items-center gap-1 text-xs font-semibold text-blue-600 transition hover:text-blue-700"
              >
                <CheckCheck size={14} />
                Mark all read
              </button>
            )}
          </div>

          {/* List */}
          <div className="max-h-96 divide-y divide-gray-100 overflow-y-auto">
            {loading && recentNotifications.length === 0 ? (
              <div className="flex items-center justify-center py-10 text-gray-500">
                <Loader2 size={20} className="animate-spin text-blue-600" />
              </div>
            ) : recentNotifications.length === 0 ? (
              <div className="px-4 py-10 text-center">
                <Bell size={24} className="mx-auto mb-2 text-gray-300" />
                <p className="text-sm font-medium text-gray-700">
                  You&apos;re all caught up
                </p>
                <p className="mt-1 text-xs text-gray-500">
                  Likes, comments, connections, and job updates appear here.
                </p>
              </div>
            ) : (
              recentNotifications.map((item) => {
                const meta = getNotificationMeta(item.type);
                const TypeIcon = meta.icon;
                const actorName =
                  item.actor?.displayName || item.actor?.name || "Member";
                const actorInitial = actorName.charAt(0).toUpperCase();

                return (
                  <button
                    key={item._id}
                    type="button"
                    onClick={() => handleItemClick(item)}
                    className={`flex w-full items-start gap-3 px-4 py-3 text-left transition hover:bg-gray-50 ${
                      !item.isRead ? "bg-blue-50/40" : "bg-white"
                    }`}
                  >
                    <div className="relative shrink-0">
                      {item.actor?.avatar ? (
                        <img
                          src={item.actor.avatar}
                          alt={actorName}
                          className="h-10 w-10 rounded-full object-cover"
                        />
                      ) : (
                        <div className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-600">
                          {actorInitial}
                        </div>
                      )}

                      <span
                        className={`absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white ${meta.badgeClass}`}
                      >
                        <TypeIcon size={11} />
                      </span>
                    </div>

                    <div className="min-w-0 flex-1">
                      <p className="text-xs leading-relaxed text-gray-800">
                        {item.message}
                      </p>
                      <p className="mt-1 text-[11px] font-medium text-gray-400">
                        {formatTimeAgo(item.createdAt)}
                      </p>
                    </div>

                    {!item.isRead && (
                      <span className="mt-2 h-2 w-2 shrink-0 rounded-full bg-blue-600" />
                    )}
                  </button>
                );
              })
            )}
          </div>

          {/* Footer */}
          <div className="border-t border-gray-100 bg-gray-50/70 px-4 py-2.5 text-center">
            <Link
              to="/notifications"
              onClick={() => setOpen(false)}
              className="text-xs font-semibold text-blue-600 transition hover:text-blue-700"
            >
              View all notifications
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}

export default NotificationBell;
