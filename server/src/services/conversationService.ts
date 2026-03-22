import mongoose from "mongoose";
import { Conversation } from "../models/Conversation.js";
import { ApiError } from "../utils/ApiError.js";

/**
 * Find an existing direct conversation between two users, or create one.
 */
export async function findOrCreateDirect(userId: string, otherUserId: string) {
  if (userId === otherUserId) {
    throw ApiError.badRequest("Cannot start a chat with yourself");
  }

  const [a, b] = [userId, otherUserId].sort();
  const oidA = new mongoose.Types.ObjectId(a);
  const oidB = new mongoose.Types.ObjectId(b);

  const existing = await Conversation.findOne({
    type: "direct",
    participants: { $all: [oidA, oidB], $size: 2 },
  });

  if (existing) return existing;

  return Conversation.create({
    type: "direct",
    participants: [oidA, oidB],
    createdBy: new mongoose.Types.ObjectId(userId),
    lastMessageAt: new Date(),
    lastMessagePreview: "",
  });
}

export function assertParticipant(conversation: { participants: mongoose.Types.ObjectId[] }, userId: string) {
  const ok = conversation.participants.some((p) => String(p) === userId);
  if (!ok) throw ApiError.forbidden("Not a member of this conversation");
}
