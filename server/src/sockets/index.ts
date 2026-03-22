import type { Server as HttpServer } from "http";
import { Server, type Socket } from "socket.io";
import { config, isAllowedClientOrigin } from "../config/index.js";
import { verifyToken } from "../utils/jwt.js";
import { User } from "../models/User.js";
import mongoose from "mongoose";

type SocketData = { userId: string };

export function initSocket(httpServer: HttpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin: (origin, cb) => {
        cb(null, isAllowedClientOrigin(origin));
      },
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  io.use(async (socket: Socket, next) => {
    try {
      const token =
        (socket.handshake.auth as { token?: string }).token ||
        (typeof socket.handshake.query.token === "string" ? socket.handshake.query.token : undefined);
      if (!token) return next(new Error("Unauthorized"));

      const payload = verifyToken(token);
      (socket.data as SocketData).userId = payload.userId;
      next();
    } catch {
      next(new Error("Unauthorized"));
    }
  });

  io.on("connection", async (socket: Socket) => {
    const { userId } = socket.data as SocketData;
    const sid = socket.id;

    await User.findByIdAndUpdate(userId, {
      $addToSet: { socketIds: sid },
      isOnline: true,
    });

    socket.join(`user:${userId}`);

    socket.on("join:conversation", async (conversationId: string) => {
      if (!mongoose.isValidObjectId(conversationId)) return;
      const { Conversation } = await import("../models/Conversation.js");
      const conv = await Conversation.findById(conversationId);
      if (!conv) return;
      const ok = conv.participants.some((p) => String(p) === userId);
      if (!ok) return;
      socket.join(`conversation:${conversationId}`);
    });

    socket.on("leave:conversation", (conversationId: string) => {
      socket.leave(`conversation:${conversationId}`);
    });

    socket.on("typing:start", ({ conversationId }: { conversationId: string }) => {
      socket.to(`conversation:${conversationId}`).emit("typing:update", {
        conversationId,
        userId,
        typing: true,
      });
    });

    socket.on("typing:stop", ({ conversationId }: { conversationId: string }) => {
      socket.to(`conversation:${conversationId}`).emit("typing:update", {
        conversationId,
        userId,
        typing: false,
      });
    });

    socket.on("disconnect", async () => {
      await User.findByIdAndUpdate(userId, { $pull: { socketIds: sid } });
      const u = await User.findById(userId).select("socketIds lastSeen isOnline");
      if (!u) return;

      if (u.socketIds.length === 0) {
        u.isOnline = false;
        u.lastSeen = new Date();
        await u.save();
      }

      io.emit("presence:update", {
        userId,
        isOnline: u.socketIds.length > 0,
        lastSeen: u.lastSeen,
      });
    });
  });

  return io;
}
