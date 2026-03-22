import type { ConversationListItem, Message, PublicUser } from "@/types";

export function normalizeUser(raw: Record<string, unknown>): PublicUser {
  return {
    id: String(raw._id ?? raw.id),
    email: String(raw.email ?? ""),
    name: String(raw.name ?? "User"),
    avatarUrl: raw.avatarUrl ? String(raw.avatarUrl) : undefined,
    isOnline: typeof raw.isOnline === "boolean" ? raw.isOnline : undefined,
    lastSeen: raw.lastSeen ? String(raw.lastSeen) : undefined,
  };
}

export function normalizeConversation(raw: Record<string, unknown>): ConversationListItem {
  const participants = Array.isArray(raw.participants)
    ? (raw.participants as Record<string, unknown>[]).map(normalizeUser)
    : [];

  return {
    id: String(raw._id ?? raw.id),
    type: raw.type as ConversationListItem["type"],
    name: raw.name ? String(raw.name) : undefined,
    participants,
    lastMessageAt: raw.lastMessageAt ? String(raw.lastMessageAt) : new Date().toISOString(),
    lastMessagePreview: raw.lastMessagePreview ? String(raw.lastMessagePreview) : "",
    createdAt: raw.createdAt ? String(raw.createdAt) : undefined,
  };
}

export function normalizeMessage(raw: Record<string, unknown>): Message {
  const senderRaw = raw.sender;
  const sender =
    typeof senderRaw === "object" && senderRaw !== null
      ? normalizeUser(senderRaw as Record<string, unknown>)
      : String(senderRaw ?? "");

  const readByRaw = raw.readBy;
  const readBy = Array.isArray(readByRaw)
    ? (readByRaw as { userId?: unknown; readAt?: unknown }[]).map((r) => ({
        userId: String(r.userId),
        readAt: String(r.readAt ?? new Date().toISOString()),
      }))
    : [];

  const deliveredToRaw = raw.deliveredTo;
  const deliveredTo = Array.isArray(deliveredToRaw)
    ? (deliveredToRaw as unknown[]).map((id) => String(id))
    : [];

  return {
    _id: String(raw._id ?? raw.id),
    conversation: String(raw.conversation ?? ""),
    sender,
    type: (raw.type as Message["type"]) ?? "text",
    content: String(raw.content ?? ""),
    mediaUrl: raw.mediaUrl ? String(raw.mediaUrl) : undefined,
    fileName: raw.fileName ? String(raw.fileName) : undefined,
    mimeType: raw.mimeType ? String(raw.mimeType) : undefined,
    deliveredTo,
    readBy,
    createdAt: raw.createdAt ? String(raw.createdAt) : new Date().toISOString(),
    updatedAt: raw.updatedAt ? String(raw.updatedAt) : undefined,
  };
}
