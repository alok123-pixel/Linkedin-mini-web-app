import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, Check, CheckCheck, Loader2, Trash2 } from "lucide-react";
import toast from "react-hot-toast";

import Navbar from "../../components/layout/Navbar";
import Sidebar from "../../components/layout/Sidebar";
import { useAuth } from "../../context/AuthContext";
import { useNotifications } from "../../context/notificationContextObject";
import {
  formatTimeAgo,
  getNotificationMeta,
  getNotificationTarget,
} from "../../components/notifications/notificationMeta";

function Notifications() {
  const [filter, setFilter] = useState("all");
  const navigate = useNavigate();
  const { user } = useAuth();

  const {
    notifications,
    unreadCount,
    loading,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
    deleteNotification,
  } = useNotifications();

  useEffect(() => {
    const loadNotifications = async () => {
      try {
        await fetchNotifications({
          limit: 50,
          unreadOnly: filter === "unread",
        });
      } catch {
        toast.error("Unable to load notifications.");
      }
    };

    loadNotifications();
  }, [filter, fetchNotifications]);

  const handleOpenNotification = async (item) => {
    try {
      if (!item.isRead) {
        await markAsRead(item._id);
      }
    } catch {
      // Ignore read error when navigating
    }
    navigate(getNotificationTarget(item, user?.role));
  };

  const handleMarkRead = async (event, id) => {
    event.stopPropagation();
    try {
      await markAsRead(id);
    } catch {
      toast.error("Could not mark notification as read.");
    }
  };

  const handleDelete = async (event, id) => {
    event.stopPropagation();
    try {
      await deleteNotification(id);
      toast.success("Notification removed");
    } catch {
      toast.error("Could not delete notification.");
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllAsRead();
      if (filter === "unread") {
        await fetchNotifications({ limit: 50, unreadOnly: true });
      }
      toast.success("All notifications marked as read");
    } catch {
      toast.error("Could not mark all notifications as read.");
    }
  };

  return (
    <div className="min-h-screen bg-[#f3f5f8]">
      <Navbar />

      <main className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-6 px-4 py-6 md:grid-cols-12">
        <div className="w-full md:col-span-4 lg:col-span-3 lg:sticky lg:top-24 lg:self-start">
          <Sidebar />
        </div>

        <section className="space-y-4 md:col-span-8 lg:col-span-9">
          {/* Header Card */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 shadow-sm">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
                  <Bell size={22} />
                </div>
                <div>
                  <h1 className="text-lg font-bold text-gray-900">
                    Notifications
                  </h1>
                  <p className="text-sm text-gray-500">
                    Stay updated on post engagement, network requests, and job
                    applications.
                  </p>
                </div>
              </div>

              {unreadCount > 0 && (
                <button
                  type="button"
                  onClick={handleMarkAllRead}
                  className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3.5 py-2 text-xs font-semibold text-blue-700 transition hover:bg-blue-100"
                >
                  <CheckCheck size={15} />
                  Mark all as read ({unreadCount})
                </button>
              )}
            </div>

            {/* Filter Tabs */}
            <div className="mt-4 flex items-center gap-2 border-t border-gray-100 pt-4">
              <button
                type="button"
                onClick={() => setFilter("all")}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  filter === "all"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                All
              </button>
              <button
                type="button"
                onClick={() => setFilter("unread")}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  filter === "unread"
                    ? "bg-blue-600 text-white"
                    : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                }`}
              >
                Unread {unreadCount > 0 ? `(${unreadCount})` : ""}
              </button>
            </div>
          </div>

          {/* Notifications List */}
          <div className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm">
            {loading ? (
              <div className="flex items-center justify-center py-14 text-gray-500">
                <Loader2 size={24} className="animate-spin text-blue-600" />
              </div>
            ) : notifications.length === 0 ? (
              <div className="px-6 py-14 text-center">
                <Bell size={34} className="mx-auto mb-3 text-gray-300" />
                <h2 className="text-base font-semibold text-gray-800">
                  {filter === "unread"
                    ? "No unread notifications"
                    : "No notifications yet"}
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {filter === "unread"
                    ? "You have read all of your notifications."
                    : "When someone interacts with your posts, network, or jobs, you will see it here."}
                </p>
              </div>
            ) : (
              <div className="divide-y divide-gray-100">
                {notifications.map((item) => {
                  const meta = getNotificationMeta(item.type);
                  const TypeIcon = meta.icon;
                  const actorName =
                    item.actor?.displayName || item.actor?.name || "Member";
                  const actorInitial = actorName.charAt(0).toUpperCase();

                  return (
                    <div
                      key={item._id}
                      onClick={() => handleOpenNotification(item)}
                      role="button"
                      tabIndex={0}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" || event.key === " ") {
                          event.preventDefault();
                          handleOpenNotification(item);
                        }
                      }}
                      className={`flex cursor-pointer items-center justify-between gap-4 px-5 py-4 transition hover:bg-gray-50 ${
                        !item.isRead ? "bg-blue-50/40" : "bg-white"
                      }`}
                    >
                      <div className="flex min-w-0 items-start gap-3.5">
                        <div className="relative shrink-0">
                          {item.actor?.avatar ? (
                            <img
                              src={item.actor.avatar}
                              alt={actorName}
                              className="h-11 w-11 rounded-full object-cover"
                            />
                          ) : (
                            <div className="flex h-11 w-11 items-center justify-center rounded-full bg-blue-100 text-sm font-bold text-blue-600">
                              {actorInitial}
                            </div>
                          )}

                          <span
                            className={`absolute -bottom-1 -right-1 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white ${meta.badgeClass}`}
                          >
                            <TypeIcon size={11} />
                          </span>
                        </div>

                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span
                              className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                            <span className="text-xs text-gray-400">
                              {formatTimeAgo(item.createdAt)}
                            </span>
                            {!item.isRead && (
                              <span className="h-2 w-2 rounded-full bg-blue-600" />
                            )}
                          </div>

                          <p className="mt-1 text-sm font-medium text-gray-800">
                            {item.message}
                          </p>
                        </div>
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {!item.isRead && (
                          <button
                            type="button"
                            onClick={(event) => handleMarkRead(event, item._id)}
                            title="Mark as read"
                            aria-label="Mark notification as read"
                            className="rounded-lg p-2 text-blue-600 transition hover:bg-blue-100"
                          >
                            <Check size={16} />
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={(event) => handleDelete(event, item._id)}
                          title="Delete notification"
                          aria-label="Delete notification"
                          className="rounded-lg p-2 text-gray-400 transition hover:bg-red-50 hover:text-red-600"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}

export default Notifications;
