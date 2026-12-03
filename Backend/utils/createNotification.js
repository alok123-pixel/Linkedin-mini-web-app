import Notification from "../models/notification.model.js";
import { emitToUser } from "../config/socket.js";
import { enrichNotificationsWithActors } from "./notificationEnrichment.js";

const DEDUPED_TYPES = new Set(["like", "connection_request"]);

/**
 * Create an in-app notification in MongoDB and push it in real time via Socket.IO.
 */
export async function createNotification({
  recipient,
  actor,
  type,
  message,
  link = "/feed",
  entityType = null,
  entityId = null,
}) {
  try {
    if (!recipient || !actor) return null;

    if (recipient.toString() === actor.toString()) {
      return null;
    }

    let notification = null;

    // Avoid duplicate unread notifications when users toggle likes or re-send requests
    if (DEDUPED_TYPES.has(type) && entityId) {
      const existingUnread = await Notification.findOne({
        recipient,
        actor,
        type,
        entityId,
        isRead: false,
      });

      if (existingUnread) {
        existingUnread.message = message;
        existingUnread.link = link;
        await existingUnread.save();
        notification = existingUnread;
      }
    }

    if (!notification) {
      notification = await Notification.create({
        recipient,
        actor,
        type,
        message,
        link,
        entityType,
        entityId,
      });
    }

    await notification.populate("actor", "name email role");
    const [enriched] = await enrichNotificationsWithActors([notification]);
    const unreadCount = await Notification.countDocuments({
      recipient,
      isRead: false,
    });

    emitToUser(recipient, "notification:new", {
      notification: enriched || notification,
      unreadCount,
    });

    return notification;
  } catch (error) {
    console.error("Failed to create notification:", error.message);
    return null;
  }
}
