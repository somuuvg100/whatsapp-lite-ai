import mongoose from "mongoose";
import { Conversation } from "../models/Conversation.js";
import { Message, type MessageType } from "../models/Message.js";
import { ApiError } from "../utils/ApiError.js";
import type { AuthedRequest } from "../middleware/auth.js";
import type { Response } from "express";
import { assertParticipant } from "../services/conversationService.js";
import { isCloudinaryConfigured, uploadBuffer } from "../services/cloudinary.js";

function previewForMessage(type: MessageType, content: string, fileName?: string) {
  if (type === "text") return content.slice(0, 200);
  if (type === "image") return "📷 Photo";
  if (type === "pdf") return `📄 ${fileName ?? "PDF"}`;
  return `📎 ${fileName ?? "File"}`;
}

export async function listMessages(req: AuthedRequest, res: Response) {
  const { id } = req.params;
  const limit = Math.min(Number(req.query.limit) || 50, 100);
  const before = req.query.before as string | undefined;

  if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest("Invalid conversation id");

  const conv = await Conversation.findById(id);
  if (!conv) throw ApiError.notFound("Conversation not found");
  assertParticipant(conv, req.userId!);

  const filter: Record<string, unknown> = { conversation: id };
  if (before && mongoose.isValidObjectId(before)) {
    filter._id = { $lt: new mongoose.Types.ObjectId(before) };
  }

  const messages = await Message.find(filter)
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate("sender", "name avatarUrl")
    .lean();

  return res.json({ messages: messages.reverse() });
}

export async function sendMessage(req: AuthedRequest, res: Response) {
  const { id } = req.params;
  const body = req.body as {
    content?: string;
    type?: MessageType;
    mediaUrl?: string;
    fileName?: string;
    mimeType?: string;
  };

  if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest("Invalid conversation id");

  const conv = await Conversation.findById(id);
  if (!conv) throw ApiError.notFound("Conversation not found");
  assertParticipant(conv, req.userId!);

  const type: MessageType = body.type ?? "text";
  const content = (body.content ?? "").trim();

  if (type === "text" && !content) throw ApiError.badRequest("Message content required");
  if (type !== "text" && !body.mediaUrl) throw ApiError.badRequest("mediaUrl required for media messages");

  const otherParticipants = conv.participants.filter((p) => String(p) !== req.userId);

  const msg = await Message.create({
    conversation: conv._id,
    sender: new mongoose.Types.ObjectId(req.userId!),
    type,
    content: type === "text" ? content : content || previewForMessage(type, "", body.fileName),
    mediaUrl: body.mediaUrl,
    fileName: body.fileName,
    mimeType: body.mimeType,
    deliveredTo: [],
    readBy: [],
  });

  conv.lastMessageAt = new Date();
  conv.lastMessagePreview = previewForMessage(type, content, body.fileName);
  await conv.save();

  await msg.populate("sender", "name avatarUrl");

  const io = req.app.get("io");
  const payload = {
    message: msg.toObject(),
    conversationId: String(conv._id),
    recipientUserIds: otherParticipants.map((p) => String(p)),
  };

  io?.to(`conversation:${id}`).emit("message:new", payload);

  for (const uid of otherParticipants) {
    io?.to(`user:${String(uid)}`).emit("conversation:updated", {
      conversationId: String(conv._id),
      lastMessageAt: conv.lastMessageAt,
      lastMessagePreview: conv.lastMessagePreview,
    });
  }

  return res.status(201).json({ message: msg });
}

/** Multipart upload → Cloudinary → message */
export async function sendMessageWithUpload(req: AuthedRequest, res: Response) {
  if (!isCloudinaryConfigured()) {
    throw ApiError.badRequest("File uploads require Cloudinary configuration");
  }

  const { id } = req.params;
  const file = req.file;
  if (!file) throw ApiError.badRequest("File required");

  if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest("Invalid conversation id");

  const conv = await Conversation.findById(id);
  if (!conv) throw ApiError.notFound("Conversation not found");
  assertParticipant(conv, req.userId!);

  const mime = file.mimetype;
  const isImage = mime.startsWith("image/");
  const isPdf = mime === "application/pdf";

  const resourceType = isImage ? "image" : "raw";
  const uploaded = await uploadBuffer(file.buffer, {
    folder: "whatsapp-lite-ai/chat",
    resource_type: resourceType,
  });

  const type: MessageType = isImage ? "image" : isPdf ? "pdf" : "file";
  const content = previewForMessage(type, "", file.originalname);

  const otherParticipants = conv.participants.filter((p) => String(p) !== req.userId);

  const msg = await Message.create({
    conversation: conv._id,
    sender: new mongoose.Types.ObjectId(req.userId!),
    type,
    content,
    mediaUrl: uploaded.secure_url,
    fileName: file.originalname,
    mimeType: mime,
    deliveredTo: [],
    readBy: [],
  });

  conv.lastMessageAt = new Date();
  conv.lastMessagePreview = content;
  await conv.save();

  await msg.populate("sender", "name avatarUrl");

  const io = req.app.get("io");
  const payload = {
    message: msg.toObject(),
    conversationId: String(conv._id),
    recipientUserIds: otherParticipants.map((p) => String(p)),
  };

  io?.to(`conversation:${id}`).emit("message:new", payload);
  for (const uid of otherParticipants) {
    io?.to(`user:${String(uid)}`).emit("conversation:updated", {
      conversationId: String(conv._id),
      lastMessageAt: conv.lastMessageAt,
      lastMessagePreview: conv.lastMessagePreview,
    });
  }

  return res.status(201).json({ message: msg });
}

export async function markRead(req: AuthedRequest, res: Response) {
  const { id } = req.params;
  const { messageIds } = req.body as { messageIds?: string[] };

  if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest("Invalid conversation id");
  if (!Array.isArray(messageIds) || messageIds.length === 0) {
    throw ApiError.badRequest("messageIds array required");
  }

  const conv = await Conversation.findById(id);
  if (!conv) throw ApiError.notFound("Conversation not found");
  assertParticipant(conv, req.userId!);

  const now = new Date();
  const uid = new mongoose.Types.ObjectId(req.userId!);

  for (const mid of messageIds) {
    if (!mongoose.isValidObjectId(mid)) continue;
    await Message.updateOne(
      {
        _id: mid,
        conversation: conv._id,
        sender: { $ne: uid },
        "readBy.userId": { $ne: uid },
      },
      {
        $push: { readBy: { userId: uid, readAt: now } },
        $addToSet: { deliveredTo: uid },
      }
    );
  }

  const io = req.app.get("io");
  io?.to(`conversation:${id}`).emit("messages:read", {
    conversationId: id,
    userId: req.userId,
    messageIds,
    readAt: now,
  });

  return res.json({ ok: true });
}
