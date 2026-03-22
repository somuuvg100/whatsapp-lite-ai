import { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import { MessageSquare } from "lucide-react";
import { api } from "@/services/api";
import { useAuthStore } from "@/store/authStore";
import { getOtherParticipant, useChatStore } from "@/store/chatStore";
import type { ConversationListItem, Message } from "@/types";
import { formatDayLabel, startOfLocalDay } from "@/utils/dateLabels";
import { EmptyState } from "@/components/ui/EmptyState";
import { MessageBubble } from "./MessageBubble";

// Stable empty array – prevents new reference on every render inside Zustand selector
const EMPTY_MESSAGES: Message[] = [];

type Props = {
  conversationId: string | null;
  conversation: ConversationListItem | undefined;
  loading: boolean;
};

function DateSeparator({ label }: { label: string }) {
  return (
    <div className="flex items-center justify-center py-3">
      <div className="rounded-full bg-slate-200/80 px-3 py-1 text-[11px] font-medium text-slate-600 shadow-sm ring-1 ring-black/5 dark:bg-slate-800/80 dark:text-slate-300 dark:ring-white/10">
        {label}
      </div>
    </div>
  );
}

export function MessageList({ conversationId, conversation, loading }: Props) {
  const userId = useAuthStore((s) => s.user?.id);
  const messages = useChatStore((s) => (conversationId ? s.messagesByConv[conversationId] ?? EMPTY_MESSAGES : EMPTY_MESSAGES));
  const bottomRef = useRef<HTMLDivElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  /** Prevents duplicate markRead batches & Strict Mode double-invoke loops */
  const lastMarkSentKeyRef = useRef<string>("");
  const latestUnreadIdsRef = useRef<string[]>([]);

  const idsToMark = useMemo(() => {
    if (!userId) return [];
    return messages
      .filter((m) => {
        const sid = typeof m.sender === "object" && m.sender ? m.sender.id : String(m.sender);
        if (sid === userId) return false;
        return !(m.readBy ?? []).some((r) => r.userId === userId);
      })
      .map((m) => m._id)
      .sort();
  }, [messages, userId]);

  latestUnreadIdsRef.current = idsToMark;

  /** Stable dependency for effects — avoids `[].join` on a new array identity each render */
  const unreadIdsKey = idsToMark.join(",");

  useLayoutEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "auto" });
  }, [conversationId]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, conversationId]);

  useEffect(() => {
    lastMarkSentKeyRef.current = "";
  }, [conversationId]);

  useEffect(() => {
    if (!conversationId || !unreadIdsKey) return;

    const batchKey = `${conversationId}:${unreadIdsKey}`;
    if (lastMarkSentKeyRef.current === batchKey) return;
    lastMarkSentKeyRef.current = batchKey;

    const t = window.setTimeout(() => {
      const ids = latestUnreadIdsRef.current;
      if (ids.length === 0) return;
      void api.markRead(conversationId, ids).catch(() => {});
    }, 400);

    return () => window.clearTimeout(t);
  }, [conversationId, unreadIdsKey]);

  const otherId =
    conversation?.type === "direct" && userId ? getOtherParticipant(conversation, userId)?.id : undefined;

  const rows = useMemo(() => {
    type Row = { type: "sep"; key: string; label: string } | { type: "msg"; key: string; message: Message };
    const out: Row[] = [];
    let lastDay = Number.NaN;
    messages.forEach((m) => {
      const day = startOfLocalDay(new Date(m.createdAt));
      if (day !== lastDay) {
        out.push({ type: "sep", key: `sep-${day}`, label: formatDayLabel(m.createdAt) });
        lastDay = day;
      }
      out.push({ type: "msg", key: m._id, message: m });
    });
    return out;
  }, [messages]);

  if (!conversationId) {
    return (
      <div className="flex flex-1 items-center justify-center bg-gradient-to-b from-slate-50/80 to-chat-bg p-8 dark:from-slate-950/40 dark:to-slate-950/20">
        <EmptyState
          icon={MessageSquare}
          title="Welcome to WhatsApp Lite AI"
          description="Choose a conversation from the sidebar or search for someone to start messaging in real time."
        />
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex flex-1 flex-col gap-3 overflow-y-auto p-4 scrollbar-thin" ref={containerRef}>
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <div key={i} className={`flex ${i % 2 ? "justify-end" : "justify-start"}`}>
            <div className="h-11 w-[min(300px,78%)] animate-pulse rounded-2xl bg-slate-200/90 dark:bg-slate-700/80" />
          </div>
        ))}
      </div>
    );
  }

  if (!loading && messages.length === 0) {
    return (
      <div className="flex flex-1 items-center justify-center bg-gradient-to-b from-slate-50/60 to-chat-bg p-8 dark:from-slate-950/30 dark:to-slate-950/10">
        <EmptyState
          icon={MessageSquare}
          title="No messages yet"
          description="Say hello — your conversation is end-to-end styled like a premium messenger."
        />
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="flex flex-1 flex-col overflow-y-auto bg-[radial-gradient(1200px_circle_at_20%_-10%,rgba(16,185,129,0.10),transparent_55%),radial-gradient(900px_circle_at_90%_10%,rgba(59,130,246,0.08),transparent_45%)] bg-chat-bg px-3 py-4 scrollbar-thin sm:px-5 dark:bg-slate-950/35"
    >
      <div className="mx-auto flex w-full max-w-3xl flex-col gap-1.5">
        {rows.map((row) =>
          row.type === "sep" ? (
            <DateSeparator key={row.key} label={row.label} />
          ) : (
            <MessageBubble
              key={row.key}
              message={row.message}
              mine={userId === (typeof row.message.sender === "object" && row.message.sender ? row.message.sender.id : String(row.message.sender))}
              otherUserId={otherId}
            />
          )
        )}
        <div ref={bottomRef} />
      </div>
    </div>
  );
}
