import { useCallback, useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import toast from "react-hot-toast";

import api from "../services/api";
import { useAuth } from "./authContextObject";
import { NotificationContext } from "./notificationContextObject";

const API_BASE = import.meta.env.VITE_API_URL || "http://localhost:3000/api";
const SOCKET_URL = API_BASE.replace(/\/api\/?$/, "");

export const NotificationProvider = ({ children }) => {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(false);
  const socketRef = useRef(null);
  const joinedPostRoomsRef = useRef(new Map());

  useEffect(() => {
    const rooms = joinedPostRoomsRef.current;

    const handleJoinPostRoom = (event) => {
      const postId = event.detail?.postId;
      if (!postId) return;

      const count = rooms.get(postId) || 0;
      rooms.set(postId, count + 1);

      if (count === 0 && socketRef.current?.connected) {
        socketRef.current.emit("post:join", postId);
      }
    };

    const handleLeavePostRoom = (event) => {
      const postId = event.detail?.postId;
      if (!postId) return;

      const count = rooms.get(postId) || 0;
      if (count <= 1) {
        rooms.delete(postId);
        if (socketRef.current?.connected) {
          socketRef.current.emit("post:leave", postId);
        }
      } else {
        rooms.set(postId, count - 1);
      }
    };

    window.addEventListener("socket:post:join", handleJoinPostRoom);
    window.addEventListener("socket:post:leave", handleLeavePostRoom);

    return () => {
      window.removeEventListener("socket:post:join", handleJoinPostRoom);
      window.removeEventListener("socket:post:leave", handleLeavePostRoom);
    };
  }, []);

  const fetchNotifications = useCallback(
    async ({ limit = 20, unreadOnly = false } = {}) => {
      if (!user) return [];

      setLoading(true);
      try {
        const response = await api.get("/notifications", {
          params: {
            limit,
            ...(unreadOnly ? { unreadOnly: "true" } : {}),
          },
        });
        const list = response.data?.notifications || [];
        setNotifications(list);
        setUnreadCount(response.data?.unreadCount ?? 0);
        return list;
      } finally {
        setLoading(false);
      }
    },
    [user]
  );

  const markAsRead = useCallback(
    async (notificationId) => {
      if (!user || !notificationId) return;

      const response = await api.patch(`/notifications/${notificationId}/read`);
      setNotifications((prev) =>
        prev.map((item) =>
          item._id === notificationId ? { ...item, isRead: true } : item
        )
      );
      if (typeof response.data?.unreadCount === "number") {
        setUnreadCount(response.data.unreadCount);
      }
    },
    [user]
  );

  const markAllAsRead = useCallback(async () => {
    if (!user) return;

    await api.patch("/notifications/read-all");
    setNotifications((prev) => prev.map((item) => ({ ...item, isRead: true })));
    setUnreadCount(0);
  }, [user]);

  const deleteNotification = useCallback(
    async (notificationId) => {
      if (!user || !notificationId) return;

      const response = await api.delete(`/notifications/${notificationId}`);
      setNotifications((prev) =>
        prev.filter((item) => item._id !== notificationId)
      );
      if (typeof response.data?.unreadCount === "number") {
        setUnreadCount(response.data.unreadCount);
      }
    },
    [user]
  );

  useEffect(() => {
    if (!user) {
      return undefined;
    }

    let ignore = false;
    let triedTokenRefresh = false;

    const loadInitialNotifications = async () => {
      try {
        const response = await api.get("/notifications", {
          params: { limit: 20 },
        });
        if (!ignore) {
          setNotifications(response.data?.notifications || []);
          setUnreadCount(response.data?.unreadCount ?? 0);
        }
      } catch {
        // Initial load errors are ignored silently; user can retry via bell/page
      }
    };

    loadInitialNotifications();

    const socket = io(SOCKET_URL, {
      withCredentials: true,
      transports: ["websocket"],
    });
    socketRef.current = socket;

    socket.on("connect", () => {
      for (const postId of joinedPostRoomsRef.current.keys()) {
        socket.emit("post:join", postId);
      }
    });

    socket.on("notification:new", (payload) => {
      const incoming = payload?.notification;
      if (!incoming) return;

      setNotifications((prev) => [
        incoming,
        ...prev.filter((item) => item._id !== incoming._id),
      ]);

      if (typeof payload?.unreadCount === "number") {
        setUnreadCount(payload.unreadCount);
      } else {
        setUnreadCount((prev) => prev + 1);
      }

      toast(incoming.message, { icon: "🔔" });
    });

    socket.on("notification:sync", (payload) => {
      if (!payload) return;

      if (payload.action === "read" && payload.notificationId) {
        setNotifications((prev) =>
          prev.map((item) =>
            item._id === payload.notificationId
              ? { ...item, isRead: true }
              : item
          )
        );
      } else if (payload.action === "read-all") {
        setNotifications((prev) =>
          prev.map((item) => ({ ...item, isRead: true }))
        );
      } else if (payload.action === "delete" && payload.notificationId) {
        setNotifications((prev) =>
          prev.filter((item) => item._id !== payload.notificationId)
        );
      }

      if (typeof payload.unreadCount === "number") {
        setUnreadCount(payload.unreadCount);
      }
    });

    socket.on("comment:new", (payload) => {
      if (!payload?.postId || !payload?.comment) return;
      window.dispatchEvent(new CustomEvent("comment:new", { detail: payload }));
    });

    socket.on("comment:deleted", (payload) => {
      if (!payload?.postId || !payload?.commentId) return;
      window.dispatchEvent(
        new CustomEvent("comment:deleted", { detail: payload })
      );
    });

    socket.on("connect_error", async (error) => {
      if (
        !triedTokenRefresh &&
        error?.message?.includes("Unauthorized")
      ) {
        triedTokenRefresh = true;
        try {
          await api.post("/auth/refresh");
          if (!ignore) {
            socket.connect();
          }
        } catch {
          // Refresh failed; auth state will handle logout
        }
      }
    });

    return () => {
      ignore = true;
      if (socketRef.current === socket) {
        socketRef.current = null;
      }
      socket.disconnect();
    };
  }, [user]);

  return (
    <NotificationContext.Provider
      value={{
        notifications: user ? notifications : [],
        unreadCount: user ? unreadCount : 0,
        loading,
        fetchNotifications,
        markAsRead,
        markAllAsRead,
        deleteNotification,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
};
