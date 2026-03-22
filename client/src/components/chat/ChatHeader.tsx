import { ArrowLeft, MoreVertical, Sparkles, X } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { toast } from "sonner";
import { Avatar } from "@/components/ui/Avatar";
import { api } from "@/services/api";
import { useAuthStore } from "@/store/authStore";
import { getOtherParticipant } from "@/store/chatStore";
import { useChatStore } from "@/store/chatStore";
import type { ConversationListItem } from "@/types";
import { cn } from "@/utils/cn";

function titleOf(conv: ConversationListItem | undefined, meId: string) {
  if (!conv) return "Select a chat";
  if (conv.type === "group") return conv.name || "Group";
  return getOtherParticipant(conv, meId)?.name ?? "Chat";
}

function statusLine(conv: ConversationListItem | undefined, meId: string) {
  if (!conv) return "";
  if (conv.type === "group") return `${conv.participants.length} members`;
  const other = getOtherParticipant(conv, meId);
  if (!other) return "";
  if (other.isOnline) return "Online";
  if (other.lastSeen) {
    const d = new Date(other.lastSeen);
    return `Last seen ${d.toLocaleString(undefined, { dateStyle: "medium", timeStyle: "short" })}`;
  }
  return "Offline";
}

type Props = {
  conversationId: string | null;
  onBack?: () => void;
};

export function ChatHeader({ conversationId, onBack }: Props) {
  const user = useAuthStore((s) => s.user);
  const conversations = useChatStore((s) => s.conversations);
  const [menu, setMenu] = useState(false);
  const [summarizing, setSummarizing] = useState(false);
  const [summaryOpen, setSummaryOpen] = useState(false);
  const [summary, setSummary] = useState<{ text: string; bullets: string[] } | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  const conv = useMemo(
    () => conversations.find((c) => c.id === conversationId),
    [conversations, conversationId]
  );

  const meId = user?.id ?? "";
  const other = conv?.type === "direct" && user ? getOtherParticipant(conv, user.id) : undefined;

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!menuRef.current?.contains(e.target as Node)) setMenu(false);
    }
    if (menu) document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [menu]);

  async function summarize() {
    if (!conversationId) return;
    setSummarizing(true);
    try {
      const res = await api.summarize(conversationId);
      setSummary({ text: res.summary, bullets: res.bullets ?? [] });
      setSummaryOpen(true);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Summarize failed");
    } finally {
      setSummarizing(false);
      setMenu(false);
    }
  }

  return (
    <>
      <header className="flex items-center gap-3 border-b border-chat-border/80 bg-chat-panel/90 px-4 py-3.5 backdrop-blur-xl">
        {onBack && (
          <button
            type="button"
            onClick={onBack}
            className="rounded-xl p-2 text-slate-600 transition hover:bg-slate-100 active:scale-95 md:hidden dark:text-slate-300 dark:hover:bg-slate-800"
            aria-label="Back"
          >
            <ArrowLeft className="h-5 w-5" />
          </button>
        )}
        <Avatar
          name={titleOf(conv, meId)}
          src={other?.avatarUrl}
          size="md"
          online={conv?.type === "direct" ? !!other?.isOnline : undefined}
        />
        <div className="min-w-0 flex-1">
          <h2 className="truncate text-sm font-semibold tracking-tight">{titleOf(conv, meId)}</h2>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">{statusLine(conv, meId)}</p>
        </div>
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenu((m) => !m)}
            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 active:scale-95 dark:hover:bg-slate-800"
            aria-haspopup="menu"
            aria-expanded={menu}
          >
            <MoreVertical className="h-5 w-5" />
          </button>
          {menu && (
            <div className="absolute right-0 z-30 mt-1 w-56 rounded-xl border border-chat-border bg-chat-panel py-1 shadow-xl ring-1 ring-black/5 dark:ring-white/10">
              <button
                type="button"
                disabled={!conversationId || summarizing}
                onClick={() => void summarize()}
                className="flex w-full items-center gap-2 px-3 py-2.5 text-left text-sm transition hover:bg-slate-100 disabled:opacity-50 dark:hover:bg-slate-800"
              >
                <Sparkles className="h-4 w-4 text-emerald-600" />
                {summarizing ? "Summarizing…" : "Summarize chat"}
              </button>
            </div>
          )}
        </div>
      </header>

      {summaryOpen &&
        summary &&
        createPortal(
          <div
            className="fixed inset-0 z-[100] flex items-center justify-center bg-black/55 p-4 backdrop-blur-sm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="summary-title"
            onMouseDown={(e) => e.target === e.currentTarget && setSummaryOpen(false)}
          >
            <div className="max-h-[min(560px,85vh)] w-full max-w-lg overflow-y-auto rounded-2xl border border-chat-border bg-chat-panel p-5 shadow-2xl scrollbar-thin">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Sparkles className="h-5 w-5 shrink-0 text-emerald-600" />
                  <h2 id="summary-title" className="text-base font-semibold">
                    Conversation summary
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => setSummaryOpen(false)}
                  className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
                  aria-label="Close"
                >
                  <X className="h-5 w-5" />
                </button>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-700 dark:text-slate-200">{summary.text}</p>
              {summary.bullets.length > 0 && (
                <ul className="mt-4 list-disc space-y-2 pl-5 text-sm text-slate-600 dark:text-slate-300">
                  {summary.bullets.map((b, i) => (
                    <li key={i} className="leading-relaxed">
                      {b}
                    </li>
                  ))}
                </ul>
              )}
              <button
                type="button"
                onClick={() => setSummaryOpen(false)}
                className={cn(
                  "mt-6 w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white",
                  "transition hover:bg-emerald-500 active:scale-[0.99]"
                )}
              >
                Done
              </button>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
