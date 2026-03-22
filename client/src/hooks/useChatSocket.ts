import { useEffect } from "react";
import { connectSocket, disconnectSocket, getSocket } from "@/services/socket";
import { useAuthStore } from "@/store/authStore";
import { useChatStore } from "@/store/chatStore";
import { normalizeMessage } from "@/utils/normalize";

export function useChatSocket() {
  const token = useAuthStore((s) => s.token);

  useEffect(() => {
    if (!token) {
      disconnectSocket();
      return;
    }

    const s = connectSocket();

    const onNew = (payload: { message: Record<string, unknown>; conversationId: string }) => {
      const msg = normalizeMessage({
        ...payload.message,
        conversation: payload.conversationId,
      });
      useChatStore.getState().appendMessage(payload.conversationId, msg);

      const me = useAuthStore.getState().user?.id;
      const sid =
        typeof msg.sender === "object" && msg.sender && "id" in msg.sender
          ? msg.sender.id
          : String(msg.sender);
      const active = useChatStore.getState().activeConversationId;
      if (me && sid !== me && payload.conversationId !== active) {
        useChatStore.getState().incrementUnread(payload.conversationId);
      }
    };

    const onConvUpdated = (payload: {
      conversationId: string;
      lastMessageAt: string;
      lastMessagePreview: string;
    }) => {
      useChatStore.getState().patchConversationMeta(payload.conversationId, {
        lastMessageAt: payload.lastMessageAt,
        lastMessagePreview: payload.lastMessagePreview,
      });
    };

    const onTyping = (payload: { conversationId: string; userId: string; typing: boolean }) => {
      useChatStore.getState().setTyping(payload.conversationId, payload.userId, payload.typing);
    };

    const onRead = (payload: { conversationId: string; userId: string; messageIds: string[]; readAt: string }) => {
      useChatStore.getState().updateMessageRead(payload.conversationId, {
        messageIds: payload.messageIds,
        userId: payload.userId,
        readAt: payload.readAt,
      });
    };

    s.on("message:new", onNew);
    s.on("conversation:updated", onConvUpdated);
    s.on("typing:update", onTyping);
    s.on("messages:read", onRead);

    return () => {
      s.off("message:new", onNew);
      s.off("conversation:updated", onConvUpdated);
      s.off("typing:update", onTyping);
      s.off("messages:read", onRead);
    };
  }, [token]);

  return { getSocket };
}

export function joinConversationRoom(conversationId: string) {
  const s = getSocket();
  s?.emit("join:conversation", conversationId);
}

export function leaveConversationRoom(conversationId: string) {
  const s = getSocket();
  s?.emit("leave:conversation", conversationId);
}

export function emitTyping(conversationId: string, typing: boolean) {
  const s = getSocket();
  if (!s) return;
  if (typing) s.emit("typing:start", { conversationId });
  else s.emit("typing:stop", { conversationId });
}
