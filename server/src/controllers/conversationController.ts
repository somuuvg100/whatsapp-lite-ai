import mongoose from "mongoose";
import { Conversation } from "../models/Conversation.js";
import { User } from "../models/User.js";
import { ApiError } from "../utils/ApiError.js";
import type { AuthedRequest } from "../middleware/auth.js";
import type { Response } from "express";
import { assertParticipant, findOrCreateDirect } from "../services/conversationService.js";

export async function listConversations(req: AuthedRequest, res: Response) {
  const userId = req.userId!;

  const items = await Conversation.find({ participants: userId })
    .sort({ lastMessageAt: -1 })
    .populate("participants", "name email avatarUrl isOnline lastSeen")
    .lean();

  const shaped = items.map((c) => {
    const other =
      c.type === "direct"
        ? (c.participants as unknown as { _id: string; name: string; email: string; avatarUrl?: string; isOnline: boolean; lastSeen: Date }[]).find(
            (p) => String(p._id) !== userId
          )
        : undefined;

    return {
      id: String(c._id),
      type: c.type,
      name: c.type === "group" ? c.name : other?.name,
      participants: c.participants,
      lastMessageAt: c.lastMessageAt,
      lastMessagePreview: c.lastMessagePreview,
      createdAt: c.createdAt,
    };
  });

  return res.json({ conversations: shaped });
}

export async function createDirect(req: AuthedRequest, res: Response) {
  const { userId: otherUserId } = req.body as { userId: string };
  if (!otherUserId || !mongoose.isValidObjectId(otherUserId)) {
    throw ApiError.badRequest("Valid userId required");
  }

  const other = await User.findById(otherUserId);
  if (!other) throw ApiError.notFound("User not found");

  const conv = await findOrCreateDirect(req.userId!, otherUserId);
  await conv.populate("participants", "name email avatarUrl isOnline lastSeen");

  return res.status(201).json({ conversation: conv });
}

export async function createGroup(req: AuthedRequest, res: Response) {
  const { name, participantIds } = req.body as { name: string; participantIds: string[] };

  if (!name?.trim()) throw ApiError.badRequest("Group name required");
  if (!Array.isArray(participantIds) || participantIds.length < 1) {
    throw ApiError.badRequest("At least one other participant required");
  }

  const unique = [...new Set([...participantIds, req.userId!])];
  for (const id of unique) {
    if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest(`Invalid id: ${id}`);
  }

  const users = await User.find({ _id: { $in: unique } });
  if (users.length !== unique.length) throw ApiError.badRequest("One or more users not found");

  const conv = await Conversation.create({
    type: "group",
    name: name.trim(),
    participants: unique.map((id) => new mongoose.Types.ObjectId(id)),
    createdBy: new mongoose.Types.ObjectId(req.userId!),
    lastMessageAt: new Date(),
    lastMessagePreview: "",
  });

  await conv.populate("participants", "name email avatarUrl isOnline lastSeen");
  return res.status(201).json({ conversation: conv });
}

export async function getConversation(req: AuthedRequest, res: Response) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) throw ApiError.badRequest("Invalid conversation id");

  const conv = await Conversation.findById(id).populate("participants", "name email avatarUrl isOnline lastSeen");
  if (!conv) throw ApiError.notFound("Conversation not found");

  assertParticipant(conv, req.userId!);

  return res.json({ conversation: conv });
}
