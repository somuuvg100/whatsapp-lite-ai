import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { useShallow } from "zustand/react/shallow";
import { toast } from "sonner";
import { AiSearchPanel } from "@/components/chat/AiSearchPanel";
import { ChatHeader } from "@/components/chat/ChatHeader";
import { ChatInput } from "@/components/chat/ChatInput";
import { MessageList } from "@/components/chat/MessageList";
import { NewGroupModal } from "@/components/chat/NewGroupModal";
import { Sidebar } from "@/components/chat/Sidebar";
import { TypingIndicator } from "@/components/chat/TypingIndicator";
import { UserSearch } from "@/components/chat/UserSearch";
import { joinConversationRoom, leaveConversationRoom, useChatSocket } from "@/hooks/useChatSocket";
import { disconnectSocket } from "@/services/socket";
import { api } from "@/services/api";
import { useAuthStore } from "@/store/authStore";
import { useChatStore } from "@/store/chatStore";
import type { PublicUser } from "@/types";
import { cn } from "@/utils/cn";

export function ChatPage() {
  const navigate = useNavigate();
  const clearSession = useAuthStore((s) => s.clearSession);

  const {
    conversations,
    setConversations,
    upsertConversation,
    setMessages,
    activeConversationId: activeId,
    setActiveConversation: setActive,
    resetChat,
  } = useChatStore(
    useShallow((s) => ({
      conversations: s.conversations,
      setConversations: s.setConversations,
      upsertConversation: s.upsertConversation,
      setMessages: s.setMessages,
      activeConversationId: s.activeConversationId,
      setActiveConversation: s.setActiveConversation,
      resetChat: s.resetChat,
    }))
  );

  useChatSocket();

  const [listLoading, setListLoading] = useState(true);
  const [msgLoading, setMsgLoading] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [groupOpen, setGroupOpen] = useState(false);
  const [aiOpen, setAiOpen] = useState(false);

  const activeConv = conversations.find((c) => c.id === activeId);

  const refreshConversations = useCallback(async () => {
    const res = await api.conversations();
    setConversations(res.conversations);
  }, [setConversations]);

  useEffect(() => {
    let cancelled = false;
    void (async () => {
      try {
        await refreshConversations();
      } catch (e) {
        if (!cancelled) toast.error(e instanceof Error ? e.message : "Failed to load chats");
      } finally {
        if (!cancelled) setListLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [refreshConversations]);

  useEffect(() => {
    if (!activeId) return;

    let cancelled = false;
    joinConversationRoom(activeId);
    setMsgLoading(true);
    void (async () => {
      try {
        const res = await api.messages(activeId, { limit: 80 });
        if (!cancelled) setMessages(activeId, res.messages);
      } catch (e) {
        if (!cancelled) toast.error(e instanceof Error ? e.message : "Failed to load messages");
      } finally {
        if (!cancelled) setMsgLoading(false);
      }
    })();

    return () => {
      cancelled = true;
      leaveConversationRoom(activeId);
    };
  }, [activeId, setMessages]);

  async function onPickUser(u: PublicUser) {
    try {
      const res = await api.createDirect(u.id);
      upsertConversation(res.conversation);
      setActive(res.conversation.id);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not start chat");
    }
  }

  function onLogout() {
    disconnectSocket();
    resetChat();
    clearSession();
    navigate("/login", { replace: true });
  }

  return (
    <div className="flex h-full min-h-0 bg-chat-bg">
      <div
        className={cn(
          "flex min-h-0 w-full max-w-[380px] shrink-0 flex-col border-r border-chat-border",
          activeId ? "hidden md:flex" : "flex"
        )}
      >
        <Sidebar
          loading={listLoading}
          searchOpen={searchOpen}
          onOpenSearch={() => setSearchOpen(true)}
          onOpenGroup={() => setGroupOpen(true)}
          onOpenAi={() => setAiOpen(true)}
          onSelect={(id) => setActive(id)}
          onLogout={onLogout}
        />
      </div>

      <section
        className={cn(
          "min-h-0 min-w-0 flex-1 flex-col",
          activeId ? "flex" : "hidden md:flex"
        )}
      >
        <ChatHeader
          conversationId={activeId}
          onBack={activeId ? () => setActive(null) : undefined}
        />
        <MessageList conversationId={activeId} conversation={activeConv} loading={msgLoading} />
        <TypingIndicator conversationId={activeId} conversation={activeConv} />
        <ChatInput conversationId={activeId} />
      </section>

      <UserSearch open={searchOpen} onClose={() => setSearchOpen(false)} onPickUser={(u) => void onPickUser(u)} />
      <NewGroupModal
        open={groupOpen}
        onClose={() => setGroupOpen(false)}
        onCreated={(conv) => {
          upsertConversation(conv);
          setActive(conv.id);
        }}
      />
      <AiSearchPanel open={aiOpen} onClose={() => setAiOpen(false)} conversationId={activeId} />
    </div>
  );
}
