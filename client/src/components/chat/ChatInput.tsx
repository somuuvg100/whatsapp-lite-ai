import { AnimatePresence, motion } from "framer-motion";
import { Loader2, Paperclip, SendHorizontal, Sparkles } from "lucide-react";
import { lazy, Suspense, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { emitTyping } from "@/hooks/useChatSocket";
import { api } from "@/services/api";
import { useChatStore } from "@/store/chatStore";
import { useThemeStore } from "@/store/themeStore";
import { cn } from "@/utils/cn";

const LazyEmojiPickerPanel = lazy(() =>
  import("./EmojiPickerPanel").then((m) => ({ default: m.EmojiPickerPanel }))
);

type Props = {
  conversationId: string | null;
};

function EmojiFallback() {
  return (
    <div className="h-[400px] w-[320px] animate-pulse rounded-xl bg-slate-100 ring-1 ring-black/5 dark:bg-slate-800 dark:ring-white/10" />
  );
}

export function ChatInput({ conversationId }: Props) {
  const [text, setText] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [sending, setSending] = useState(false);
  const [uploading, setUploading] = useState(false);
  const suggestions = useChatStore((s) => s.suggestions);
  const setSuggestions = useChatStore((s) => s.setSuggestions);
  const theme = useThemeStore((s) => s.theme);
  const fileRef = useRef<HTMLInputElement>(null);
  const typingTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const emojiWrapRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!conversationId) {
      setSuggestions([]);
      return;
    }
    let cancelled = false;
    void (async () => {
      try {
        const res = await api.smartReplies(conversationId);
        if (!cancelled) setSuggestions(res.suggestions);
      } catch {
        if (!cancelled) setSuggestions([]);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [conversationId, setSuggestions]);

  useEffect(() => {
    function onDoc(e: MouseEvent) {
      if (!emojiWrapRef.current?.contains(e.target as Node)) setEmojiOpen(false);
    }
    if (emojiOpen) document.addEventListener("mousedown", onDoc);
    return () => document.removeEventListener("mousedown", onDoc);
  }, [emojiOpen]);

  function onTyping() {
    if (!conversationId) return;
    emitTyping(conversationId, true);
    if (typingTimer.current) clearTimeout(typingTimer.current);
    typingTimer.current = setTimeout(() => emitTyping(conversationId, false), 1200);
  }

  async function sendText(override?: string) {
    const trimmed = (override ?? text).trim();
    if (!conversationId || !trimmed || sending) return;
    setSending(true);
    try {
      await api.sendMessage(conversationId, { content: trimmed, type: "text" });
      setText("");
      emitTyping(conversationId, false);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Failed to send");
    } finally {
      setSending(false);
    }
  }

  async function onPickFile(f: File | null) {
    if (!f || !conversationId) return;
    setUploading(true);
    try {
      await api.uploadFile(conversationId, f);
      toast.success("File sent");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
      if (fileRef.current) fileRef.current.value = "";
    }
  }

  if (!conversationId) {
    return <div className="h-[72px] shrink-0 border-t border-chat-border/80 bg-chat-panel/80" />;
  }

  return (
    <div className="shrink-0 border-t border-chat-border/80 bg-chat-panel/95 px-3 py-3 backdrop-blur-xl">
      <AnimatePresence>
        {suggestions.length > 0 && (
          <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 6 }}
            className="mb-3 rounded-2xl border border-emerald-500/15 bg-emerald-500/[0.06] px-3 py-2.5"
          >
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-emerald-700/80 dark:text-emerald-300/80">
              Suggested replies
            </p>
            <div className="flex flex-wrap gap-2">
              {suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => void sendText(s)}
                  className="inline-flex max-w-full items-center gap-1.5 rounded-full border border-emerald-500/25 bg-white/70 px-3 py-1.5 text-left text-xs font-medium text-emerald-900 shadow-sm transition hover:border-emerald-500/40 hover:bg-white dark:bg-slate-950/40 dark:text-emerald-100 dark:hover:bg-slate-950/70"
                >
                  <Sparkles className="h-3.5 w-3.5 shrink-0 opacity-80" />
                  <span className="line-clamp-2">{s}</span>
                </button>
              ))}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <div className="flex items-end gap-2">
        <div className="relative" ref={emojiWrapRef}>
          <button
            type="button"
            onClick={() => setEmojiOpen((v) => !v)}
            className="mb-1 rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 active:scale-95 dark:hover:bg-slate-800"
            aria-label="Emoji"
          >
            🙂
          </button>
          {emojiOpen && (
            <div className="absolute bottom-12 left-0 z-40 overflow-hidden rounded-2xl shadow-2xl ring-1 ring-black/10 dark:ring-white/10">
              <Suspense fallback={<EmojiFallback />}>
                <LazyEmojiPickerPanel
                  theme={theme}
                  onPick={(emoji) => {
                    setText((t) => t + emoji);
                    setEmojiOpen(false);
                  }}
                />
              </Suspense>
            </div>
          )}
        </div>

        <input
          ref={fileRef}
          type="file"
          className="hidden"
          accept="image/*,application/pdf,.pdf"
          onChange={(e) => void onPickFile(e.target.files?.[0] ?? null)}
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => fileRef.current?.click()}
          className="mb-1 rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 disabled:opacity-50 active:scale-95 dark:hover:bg-slate-800"
          title="Attach"
        >
          {uploading ? <Loader2 className="h-5 w-5 animate-spin" /> : <Paperclip className="h-5 w-5" />}
        </button>

        <textarea
          rows={1}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            onTyping();
          }}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              void sendText();
            }
          }}
          placeholder="Type a message"
          className={cn(
            "max-h-36 min-h-[44px] flex-1 resize-none rounded-2xl border border-chat-border bg-white px-4 py-2.5 text-sm outline-none",
            "transition focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/12",
            "dark:bg-slate-950 dark:text-white"
          )}
        />

        <motion.button
          whileTap={{ scale: 0.96 }}
          type="button"
          disabled={sending || !text.trim()}
          onClick={() => void sendText()}
          className="mb-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-lg shadow-emerald-900/15 transition hover:bg-emerald-500 disabled:opacity-40"
        >
          {sending ? <Loader2 className="h-5 w-5 animate-spin" /> : <SendHorizontal className="h-5 w-5" />}
        </motion.button>
      </div>
    </div>
  );
}
