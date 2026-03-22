import { motion } from "framer-motion";
import { Loader2, Sparkles, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/services/api";
import { cn } from "@/utils/cn";

type Props = {
  open: boolean;
  onClose: () => void;
  conversationId: string | null;
};

export function AiSearchPanel({ open, onClose, conversationId }: Props) {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [answer, setAnswer] = useState<string | null>(null);
  const [sources, setSources] = useState<{ messageId: string; excerpt: string; createdAt: string }[]>([]);

  useEffect(() => {
    if (!open) {
      setQ("");
      setAnswer(null);
      setSources([]);
      setLoading(false);
    }
  }, [open]);

  if (!open) return null;

  async function run() {
    if (!q.trim()) return;
    setLoading(true);
    setAnswer(null);
    setSources([]);
    try {
      const res = await api.rag(q.trim(), conversationId ?? undefined);
      setAnswer(res.answer);
      setSources(res.sources ?? []);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Search failed");
    } finally {
      setLoading(false);
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-40 flex items-start justify-center bg-black/50 p-4 pt-16 backdrop-blur-sm sm:pt-20"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ y: -8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="max-h-[min(640px,90vh)] w-full max-w-lg overflow-y-auto rounded-2xl border border-chat-border bg-chat-panel shadow-2xl scrollbar-thin"
      >
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-chat-border bg-chat-panel/95 px-4 py-3 backdrop-blur">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-emerald-600" />
            <h3 className="text-sm font-semibold">Smart chat search</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-500 transition hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-4 p-4">
          <p className="text-xs leading-relaxed text-slate-500 dark:text-slate-400">
            {conversationId
              ? "Answers use messages from this chat as context."
              : "Answers use recent messages across your chats as context."}
          </p>
          <textarea
            value={q}
            onChange={(e) => setQ(e.target.value)}
            rows={3}
            placeholder='e.g. "What did we decide about the launch date?"'
            className={cn(
              "w-full rounded-xl border border-chat-border bg-white px-3 py-2.5 text-sm outline-none transition focus:border-emerald-500/50 focus:ring-4 focus:ring-emerald-500/10",
              "dark:bg-slate-950 dark:text-white"
            )}
          />
          <button
            type="button"
            disabled={loading || !q.trim()}
            onClick={() => void run()}
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-500 disabled:opacity-50"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Sparkles className="h-4 w-4" />}
            Ask AI
          </button>

          {loading && (
            <div className="space-y-3 rounded-xl border border-chat-border bg-slate-50/80 p-4 dark:bg-slate-900/50">
              <div className="h-4 w-3/4 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
              <div className="h-4 w-full animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
              <div className="h-4 w-5/6 animate-pulse rounded bg-slate-200 dark:bg-slate-700" />
            </div>
          )}

          {!loading && answer && (
            <div className="space-y-3">
              <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/[0.06] p-4 text-sm leading-relaxed text-slate-800 dark:text-slate-100">
                {answer}
              </div>
              {sources.length > 0 && (
                <div className="rounded-xl border border-chat-border bg-slate-50/80 p-3 dark:bg-slate-900/40">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                    Sources
                  </p>
                  <ul className="space-y-2">
                    {sources.map((s) => (
                      <li key={s.messageId} className="text-xs text-slate-600 dark:text-slate-300">
                        <span className="text-slate-400">
                          {new Date(s.createdAt).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" })}
                        </span>
                        <span className="mx-2 text-slate-300 dark:text-slate-600">·</span>
                        <span className="line-clamp-3">{s.excerpt}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
