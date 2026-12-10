import { Server } from "socket.io";
import jwt from "jsonwebtoken";
import User from "../models/user.model.js";

let io = null;

function parseCookies(cookieHeader = "") {
  const cookies = {};
  if (!cookieHeader) return cookies;

  cookieHeader.split(";").forEach((part) => {
    const separatorIndex = part.indexOf("=");
    if (separatorIndex === -1) return;
    const key = part.slice(0, separatorIndex).trim();
    const rawValue = part.slice(separatorIndex + 1).trim();
    if (!key) return;
    try {
      cookies[key] = decodeURIComponent(rawValue);
    } catch {
      cookies[key] = rawValue;
    }
  });

  return cookies;
}

export function initSocket(httpServer) {
  io = new Server(httpServer, {
    cors: {
      origin: process.env.ORIGIN,
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const cookies = parseCookies(socket.handshake.headers?.cookie || "");
      const token = cookies.accessToken;

      if (!token) {
        return next(new Error("Unauthorized: missing access token"));
      }

      const decoded = jwt.verify(token, process.env.ACCESS_TOKEN_SECRET);
      const user = await User.findById(decoded.id).select(
        "-password -refreshTokenHash"
      );

      if (!user || user.status !== "active") {
        return next(new Error("Unauthorized: invalid user"));
      }

      socket.user = user;
      return next();
    } catch (error) {
      return next(new Error(`Unauthorized: ${error.message}`));
    }
  });

  io.on("connection", (socket) => {
    const userRoom = socket.user._id.toString();
    socket.join(userRoom);
  });

  return io;
}

export function emitToUser(userId, event, payload) {
  if (!io || !userId) return;
  io.to(userId.toString()).emit(event, payload);
}

export function emitToAll(event, payload) {
  if (!io) return;
  io.emit(event, payload);
}
