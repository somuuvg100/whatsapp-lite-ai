import { motion } from "framer-motion";
import { Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/services/api";
import type { PublicUser } from "@/types";
import { cn } from "@/utils/cn";

type Props = {
  open: boolean;
  onClose: () => void;
  onPickUser: (user: PublicUser) => void;
};

export function UserSearch({ open, onClose, onPickUser }: Props) {
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [users, setUsers] = useState<PublicUser[]>([]);

  useEffect(() => {
    if (!open) return;
    if (q.trim().length < 2) {
      setUsers([]);
      return;
    }
    let cancelled = false;
    setLoading(true);
    const t = window.setTimeout(() => {
      void (async () => {
        try {
          const res = await api.searchUsers(q.trim());
          if (!cancelled) setUsers(res.users);
        } catch (e) {
          if (!cancelled) toast.error(e instanceof Error ? e.message : "Search failed");
        } finally {
          if (!cancelled) setLoading(false);
        }
      })();
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [q, open]);

  if (!open) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="fixed inset-0 z-40 flex items-start justify-center bg-black/50 p-4 pt-24 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ y: -8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-chat-border bg-chat-panel shadow-2xl"
      >
        <div className="flex items-center gap-2 border-b border-chat-border px-3 py-2">
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search by name or email"
            className="flex-1 rounded-xl border border-transparent bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-500/40 dark:bg-slate-900 dark:text-white"
          />
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="max-h-80 overflow-y-auto scrollbar-thin p-2">
          {loading && (
            <div className="flex items-center justify-center py-8 text-slate-500">
              <Loader2 className="h-6 w-6 animate-spin" />
            </div>
          )}
          {!loading &&
            users.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => {
                  onPickUser(u);
                  onClose();
                  setQ("");
                }}
                className={cn(
                  "flex w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm transition",
                  "hover:bg-slate-100 dark:hover:bg-slate-800"
                )}
              >
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-500/15 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                  {u.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate font-medium">{u.name}</p>
                  <p className="truncate text-xs text-slate-500">{u.email}</p>
                </div>
                {u.isOnline && <span className="ml-auto h-2 w-2 rounded-full bg-emerald-500" />}
              </button>
            ))}
          {!loading && q.trim().length >= 2 && users.length === 0 && (
            <p className="py-8 text-center text-sm text-slate-500">No users found</p>
          )}
        </div>
      </motion.div>
    </motion.div>
  );
}
