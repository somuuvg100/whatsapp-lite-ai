import { AnimatePresence, motion } from "framer-motion";
import { LogOut, MessageSquarePlus, Moon, Search, Sparkles, Sun } from "lucide-react";
import { useMemo } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { useAuthStore } from "@/store/authStore";
import { getOtherParticipant, useChatStore } from "@/store/chatStore";
import { useThemeStore } from "@/store/themeStore";
import type { ConversationListItem } from "@/types";
import { cn } from "@/utils/cn";

function formatTime(iso: string) {
  const d = new Date(iso);
  const now = new Date();
  const sameDay = d.toDateString() === now.toDateString();
  return sameDay
    ? d.toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" })
    : d.toLocaleDateString(undefined, { month: "short", day: "numeric" });
}

function titleOf(conv: ConversationListItem, meId: string) {
  if (conv.type === "group") return conv.name || "Group";
  return getOtherParticipant(conv, meId)?.name ?? "Chat";
}

type Props = {
  loading: boolean;
  searchOpen: boolean;
  onOpenSearch: () => void;
  onOpenGroup: () => void;
  onOpenAi: () => void;
  onSelect: (id: string) => void;
  onLogout: () => void;
};

export function Sidebar({
  loading,
  searchOpen,
  onOpenSearch,
  onOpenGroup,
  onOpenAi,
  onSelect,
  onLogout,
}: Props) {
  const user = useAuthStore((s) => s.user);
  const conversations = useChatStore((s) => s.conversations);
  const activeId = useChatStore((s) => s.activeConversationId);
  const unreadByConversation = useChatStore((s) => s.unreadByConversation);
  const theme = useThemeStore((s) => s.theme);
  const toggleTheme = useThemeStore((s) => s.toggle);

  const sorted = useMemo(
    () => [...conversations].sort((a, b) => new Date(b.lastMessageAt).getTime() - new Date(a.lastMessageAt).getTime()),
    [conversations]
  );

  return (
    <aside className="flex h-full w-full flex-col border-r border-chat-border/80 bg-chat-panel/85 backdrop-blur-xl md:max-w-[380px]">
      <header className="flex items-center gap-3 border-b border-chat-border/80 px-4 py-3.5">
        <Avatar name={user?.name ?? "?"} size="md" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold tracking-tight">{user?.name ?? "…"}</p>
          <p className="truncate text-xs text-slate-500 dark:text-slate-400">{user?.email}</p>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={toggleTheme}
            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 active:scale-95 dark:hover:bg-slate-800"
            title={theme === "dark" ? "Light mode" : "Dark mode"}
          >
            {theme === "dark" ? <Sun className="h-5 w-5" /> : <Moon className="h-5 w-5" />}
          </button>
          <button
            type="button"
            onClick={onLogout}
            className="rounded-xl p-2 text-slate-500 transition hover:bg-red-500/10 hover:text-red-600 active:scale-95"
            title="Log out"
          >
            <LogOut className="h-5 w-5" />
          </button>
        </div>
      </header>

      <div className="flex gap-2 border-b border-chat-border/80 px-3 py-2.5">
        <button
          type="button"
          onClick={onOpenSearch}
          className={cn(
            "flex flex-1 items-center gap-2 rounded-2xl border px-3 py-2 text-left text-sm transition active:scale-[0.99]",
            searchOpen
              ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-800 dark:text-emerald-200"
              : "border-chat-border bg-slate-50 text-slate-500 hover:border-emerald-500/25 hover:bg-white dark:bg-slate-900/40 dark:text-slate-400 dark:hover:bg-slate-900/70"
          )}
        >
          <Search className="h-4 w-4 shrink-0 opacity-80" />
          <span className="truncate">Search people…</span>
        </button>
        <button
          type="button"
          onClick={onOpenGroup}
          className="rounded-2xl border border-chat-border bg-slate-50 p-2 text-slate-600 transition hover:border-emerald-500/30 hover:bg-white active:scale-95 dark:bg-slate-900/40 dark:text-slate-300 dark:hover:bg-slate-900/70"
          title="New group"
        >
          <MessageSquarePlus className="h-5 w-5" />
        </button>
        <button
          type="button"
          onClick={onOpenAi}
          className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-2 text-emerald-700 transition hover:bg-emerald-500/15 active:scale-95 dark:text-emerald-300"
          title="AI search"
        >
          <Sparkles className="h-5 w-5" />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto scrollbar-thin p-2">
        {loading && (
          <div className="space-y-2 px-1">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="flex animate-pulse gap-3 rounded-2xl p-3">
                <div className="h-12 w-12 rounded-2xl bg-slate-200/90 dark:bg-slate-700/80" />
                <div className="flex-1 space-y-2 py-1">
                  <div className="h-3 w-2/3 rounded-lg bg-slate-200/90 dark:bg-slate-700/80" />
                  <div className="h-3 w-full rounded-lg bg-slate-200/90 dark:bg-slate-700/80" />
                </div>
              </div>
            ))}
          </div>
        )}

        {!loading && sorted.length === 0 && (
          <div className="px-4 py-14 text-center text-sm leading-relaxed text-slate-500 dark:text-slate-400">
            No conversations yet.
            <br />
            <span className="text-slate-400 dark:text-slate-500">Search someone above to start.</span>
          </div>
        )}

        <AnimatePresence initial={false}>
          {!loading &&
            sorted.map((c) => {
              const other = user ? getOtherParticipant(c, user.id) : undefined;
              const online = c.type === "direct" && !!other?.isOnline;
              const active = c.id === activeId;
              const title = user ? titleOf(c, user.id) : c.name ?? "Chat";
              const unread = unreadByConversation[c.id] ?? 0;

              return (
                <motion.button
                  key={c.id}
                  layout
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                  type="button"
                  onClick={() => onSelect(c.id)}
                  className={cn(
                    "group relative flex w-full items-center gap-3 rounded-2xl p-3 text-left transition",
                    active
                      ? "bg-emerald-500/12 ring-1 ring-emerald-500/25 shadow-sm"
                      : "hover:bg-slate-100/85 active:scale-[0.99] dark:hover:bg-slate-800/65"
                  )}
                >
                  <Avatar name={title} src={other?.avatarUrl} size="md" online={c.type === "direct" ? online : undefined} />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <span className="truncate text-sm font-semibold tracking-tight">{title}</span>
                      <span className="shrink-0 text-[11px] tabular-nums text-slate-400">{formatTime(c.lastMessageAt)}</span>
                    </div>
                    <div className="mt-0.5 flex items-center gap-2">
                      <p className="min-w-0 flex-1 truncate text-xs text-slate-500 dark:text-slate-400">
                        {c.lastMessagePreview || "—"}
                      </p>
                      {unread > 0 && (
                        <span className="inline-flex min-w-[1.25rem] items-center justify-center rounded-full bg-emerald-600 px-1.5 py-0.5 text-[10px] font-bold text-white shadow-sm">
                          {unread > 99 ? "99+" : unread}
                        </span>
                      )}
                    </div>
                  </div>
                </motion.button>
              );
            })}
        </AnimatePresence>
      </div>
    </aside>
  );
}
