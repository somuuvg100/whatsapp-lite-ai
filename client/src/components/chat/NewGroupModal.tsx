import { motion } from "framer-motion";
import { Loader2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { api } from "@/services/api";
import type { ConversationListItem, PublicUser } from "@/types";
import { cn } from "@/utils/cn";

type Props = {
  open: boolean;
  onClose: () => void;
  onCreated: (conversation: ConversationListItem) => void;
};

export function NewGroupModal({ open, onClose, onCreated }: Props) {
  const [name, setName] = useState("");
  const [q, setQ] = useState("");
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [selected, setSelected] = useState<PublicUser[]>([]);

  useEffect(() => {
    if (!open) {
      setName("");
      setQ("");
      setUsers([]);
      setSelected([]);
      return;
    }
  }, [open]);

  useEffect(() => {
    if (!open || q.trim().length < 2) {
      setUsers([]);
      return;
    }
    let cancelled = false;
    const t = window.setTimeout(() => {
      void (async () => {
        try {
          setLoading(true);
          const res = await api.searchUsers(q.trim());
          if (!cancelled) setUsers(res.users.filter((u) => !selected.some((s) => s.id === u.id)));
        } catch {
          if (!cancelled) setUsers([]);
        } finally {
          if (!cancelled) setLoading(false);
        }
      })();
    }, 300);
    return () => {
      cancelled = true;
      window.clearTimeout(t);
    };
  }, [q, open, selected]);

  async function create() {
    if (!name.trim() || selected.length === 0) {
      toast.error("Add a name and at least one member");
      return;
    }
    setCreating(true);
    try {
      const res = await api.createGroup(name.trim(), selected.map((u) => u.id));
      onCreated(res.conversation);
      toast.success("Group created");
      onClose();
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "Could not create group");
    } finally {
      setCreating(false);
    }
  }

  if (!open) return null;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="fixed inset-0 z-40 flex items-start justify-center bg-black/50 p-4 pt-20 backdrop-blur-sm"
      onMouseDown={(e) => e.target === e.currentTarget && onClose()}
    >
      <motion.div
        initial={{ y: -8, opacity: 0 }}
        animate={{ y: 0, opacity: 1 }}
        className="w-full max-w-md overflow-hidden rounded-2xl border border-chat-border bg-chat-panel shadow-2xl"
      >
        <div className="flex items-center justify-between border-b border-chat-border px-4 py-3">
          <h3 className="text-sm font-semibold">New group</h3>
          <button type="button" onClick={onClose} className="rounded-xl p-2 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800">
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="space-y-3 p-4">
          <label className="block text-xs font-medium text-slate-600 dark:text-slate-300">
            Group name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="mt-1 w-full rounded-xl border border-chat-border bg-white px-3 py-2 text-sm outline-none focus:border-emerald-500/50 dark:bg-slate-950 dark:text-white"
            />
          </label>

          <div className="flex flex-wrap gap-2">
            {selected.map((u) => (
              <button
                key={u.id}
                type="button"
                onClick={() => setSelected((s) => s.filter((x) => x.id !== u.id))}
                className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-1 text-xs font-medium text-emerald-800 dark:text-emerald-200"
              >
                {u.name}
                <X className="h-3 w-3" />
              </button>
            ))}
          </div>

          <input
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Search people to add"
            className="w-full rounded-xl border border-chat-border bg-slate-50 px-3 py-2 text-sm outline-none focus:border-emerald-500/40 dark:bg-slate-900 dark:text-white"
          />

          <div className="max-h-40 overflow-y-auto scrollbar-thin rounded-xl border border-chat-border">
            {loading && (
              <div className="flex justify-center py-6">
                <Loader2 className="h-5 w-5 animate-spin text-slate-500" />
              </div>
            )}
            {!loading &&
              users.map((u) => (
                <button
                  key={u.id}
                  type="button"
                  onClick={() => {
                    setSelected((s) => [...s, u]);
                    setQ("");
                  }}
                  className={cn(
                    "flex w-full items-center gap-2 px-3 py-2 text-left text-sm hover:bg-slate-100 dark:hover:bg-slate-800"
                  )}
                >
                  <span className="font-medium">{u.name}</span>
                  <span className="truncate text-xs text-slate-500">{u.email}</span>
                </button>
              ))}
          </div>

          <button
            type="button"
            disabled={creating}
            onClick={() => void create()}
            className="w-full rounded-xl bg-emerald-600 py-2.5 text-sm font-semibold text-white hover:bg-emerald-500 disabled:opacity-50"
          >
            {creating ? "Creating…" : "Create group"}
          </button>
        </div>
      </motion.div>
    </motion.div>
  );
}
