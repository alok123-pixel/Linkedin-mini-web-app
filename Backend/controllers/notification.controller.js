import mongoose from "mongoose";
import Notification from "../models/notification.model.js";
import { emitToUser } from "../config/socket.js";
import { enrichNotificationsWithActors } from "../utils/notificationEnrichment.js";

// GET USER NOTIFICATIONS (initial list + unread count)
export const getNotifications = async (req, res, next) => {
  try {
    const parsedLimit = Number.parseInt(req.query.limit, 10);
    const limit =
      Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.min(parsedLimit, 50)
        : 20;

    const filter = { recipient: req.user._id };
    if (req.query.unreadOnly === "true") {
      filter.isRead = false;
    }

    const [notifications, unreadCount] = await Promise.all([
      Notification.find(filter)
        .populate("actor", "name email role")
        .sort({ createdAt: -1 })
        .limit(limit)
        .lean(),
      Notification.countDocuments({
        recipient: req.user._id,
        isRead: false,
      }),
    ]);

    const enrichedNotifications = await enrichNotificationsWithActors(notifications);

    return res.status(200).json({
      success: true,
      unreadCount,
      notifications: enrichedNotifications,
    });
  } catch (error) {
    next(error);
  }
};

// MARK SINGLE NOTIFICATION AS READ
export const markAsRead = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID",
      });
    }

    const notification = await Notification.findOneAndUpdate(
      { _id: id, recipient: req.user._id },
      { $set: { isRead: true } },
      { new: true }
    );

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
    });

    emitToUser(req.user._id, "notification:sync", {
      action: "read",
      notificationId: id,
      unreadCount,
    });

    return res.status(200).json({
      success: true,
      message: "Notification marked as read",
      notification,
      unreadCount,
    });
  } catch (error) {
    next(error);
  }
};

// MARK ALL NOTIFICATIONS AS READ
export const markAllAsRead = async (req, res, next) => {
  try {
    await Notification.updateMany(
      { recipient: req.user._id, isRead: false },
      { $set: { isRead: true } }
    );

    emitToUser(req.user._id, "notification:sync", {
      action: "read-all",
      unreadCount: 0,
    });

    return res.status(200).json({
      success: true,
      message: "All notifications marked as read",
      unreadCount: 0,
    });
  } catch (error) {
    next(error);
  }
};

// DELETE SINGLE NOTIFICATION
export const deleteNotification = async (req, res, next) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid notification ID",
      });
    }

    const notification = await Notification.findOneAndDelete({
      _id: id,
      recipient: req.user._id,
    });

    if (!notification) {
      return res.status(404).json({
        success: false,
        message: "Notification not found",
      });
    }

    const unreadCount = await Notification.countDocuments({
      recipient: req.user._id,
      isRead: false,
    });

    emitToUser(req.user._id, "notification:sync", {
      action: "delete",
      notificationId: id,
      unreadCount,
    });

    return res.status(200).json({
      success: true,
      message: "Notification deleted",
      unreadCount,
    });
  } catch (error) {
    next(error);
  }
};
