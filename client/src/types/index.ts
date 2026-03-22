export type PublicUser = {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  isOnline?: boolean;
  lastSeen?: string;
};

export type ConversationType = "direct" | "group";

export type ConversationListItem = {
  id: string;
  type: ConversationType;
  name?: string;
  participants: PublicUser[];
  lastMessageAt: string;
  lastMessagePreview?: string;
  createdAt?: string;
};

export type MessageType = "text" | "image" | "file" | "pdf";

export type ReadReceipt = { userId: string; readAt: string };

export type Message = {
  _id: string;
  conversation: string;
  sender: PublicUser | string;
  type: MessageType;
  content: string;
  mediaUrl?: string;
  fileName?: string;
  mimeType?: string;
  deliveredTo?: string[];
  readBy?: ReadReceipt[];
  createdAt: string;
  updatedAt?: string;
};
