import { create } from "zustand";
import type { ConversationListItem, Message, PublicUser } from "@/types";

type TypingState = Record<string, { userId: string; typing: boolean } | undefined>;

type ChatState = {
  conversations: ConversationListItem[];
  messagesByConv: Record<string, Message[]>;
  activeConversationId: string | null;
  /** Unread counts for conversations (incremented on inbound messages while not active). */
  unreadByConversation: Record<string, number>;
  typingByConversation: TypingState;
  suggestions: string[];
  setConversations: (c: ConversationListItem[]) => void;
  upsertConversation: (c: ConversationListItem) => void;
  patchConversationMeta: (id: string, patch: Partial<ConversationListItem>) => void;
  setActiveConversation: (id: string | null) => void;
  incrementUnread: (conversationId: string) => void;
  setMessages: (conversationId: string, messages: Message[]) => void;
  appendMessage: (conversationId: string, message: Message) => void;
  updateMessageRead: (conversationId: string, payload: { messageIds: string[]; userId: string; readAt: string }) => void;
  setTyping: (conversationId: string, userId: string, typing: boolean) => void;
  setSuggestions: (s: string[]) => void;
  resetChat: () => void;
};

export const useChatStore = create<ChatState>((set) => ({
  conversations: [],
  messagesByConv: {},
  activeConversationId: null,
  unreadByConversation: {},
  typingByConversation: {},
  suggestions: [],

  setConversations: (conversations) => set({ conversations }),

  upsertConversation: (c) =>
    set((s) => {
      const idx = s.conversations.findIndex((x) => x.id === c.id);
      const next = [...s.conversations];
      if (idx >= 0) next[idx] = { ...next[idx], ...c };
      else next.unshift(c);
      next.sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime());
      return { conversations: next };
    }),

  patchConversationMeta: (id, patch) =>
    set((s) => ({
      conversations: s.conversations.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    })),

  setActiveConversation: (activeConversationId) =>
    set((s) => {
      const unreadByConversation = { ...s.unreadByConversation };
      if (activeConversationId) delete unreadByConversation[activeConversationId];
      return { activeConversationId, unreadByConversation };
    }),

  incrementUnread: (conversationId) =>
    set((s) => ({
      unreadByConversation: {
        ...s.unreadByConversation,
        [conversationId]: (s.unreadByConversation[conversationId] ?? 0) + 1,
      },
    })),

  setMessages: (conversationId, messages) =>
    set((s) => ({
      messagesByConv: { ...s.messagesByConv, [conversationId]: messages },
    })),

  appendMessage: (conversationId, message) =>
    set((s) => {
      const prev = s.messagesByConv[conversationId] ?? [];
      const exists = prev.some((m) => m._id === message._id);
      const messagesByConv = {
        ...s.messagesByConv,
        [conversationId]: exists ? prev.map((m) => (m._id === message._id ? message : m)) : [...prev, message],
      };
      return { messagesByConv };
    }),

  updateMessageRead: (conversationId, payload) =>
    set((s) => {
      const prev = s.messagesByConv[conversationId] ?? [];
      const ids = new Set(payload.messageIds);
      const messagesByConv = {
        ...s.messagesByConv,
        [conversationId]: prev.map((m) => {
          if (!ids.has(m._id)) return m;
          const readBy = [...(m.readBy ?? [])];
          if (!readBy.some((r) => r.userId === payload.userId)) {
            readBy.push({ userId: payload.userId, readAt: payload.readAt });
          }
          return { ...m, readBy };
        }),
      };
      return { messagesByConv };
    }),

  setTyping: (conversationId, userId, typing) =>
    set((s) => ({
      typingByConversation: {
        ...s.typingByConversation,
        [conversationId]: typing ? { userId, typing: true } : undefined,
      },
    })),

  setSuggestions: (suggestions) => set({ suggestions }),

  resetChat: () =>
    set({
      conversations: [],
      messagesByConv: {},
      activeConversationId: null,
      unreadByConversation: {},
      typingByConversation: {},
      suggestions: [],
    }),
}));

export function getOtherParticipant(conv: ConversationListItem, meId: string): PublicUser | undefined {
  if (conv.type !== "direct") return undefined;
  return conv.participants.find((p) => p.id !== meId);
}
