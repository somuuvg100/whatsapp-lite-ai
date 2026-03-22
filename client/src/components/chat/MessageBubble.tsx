import { memo } from "react";
import { motion } from "framer-motion";
import { Check, CheckCheck, FileText, ImageIcon } from "lucide-react";
import type { Message, PublicUser } from "@/types";
import { cn } from "@/utils/cn";

function isPublicUser(sender: Message["sender"]): sender is PublicUser {
  return typeof sender === "object" && sender !== null && "name" in sender;
}

function formatMsgTime(iso: string) {
  return new Date(iso).toLocaleTimeString(undefined, { hour: "2-digit", minute: "2-digit" });
}

export type MessageBubbleProps = {
  message: Message;
  mine: boolean;
  otherUserId?: string;
};

function MessageBubbleInner({ message, mine, otherUserId }: MessageBubbleProps) {
  const readByOther =
    mine && otherUserId && (message.readBy ?? []).some((r) => r.userId === otherUserId);

  return (
    <motion.div
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className={cn("flex w-full", mine ? "justify-end" : "justify-start")}
    >
      <div
        className={cn(
          "group/message max-w-[min(560px,88%)] rounded-[1.15rem] px-3.5 py-2 shadow-sm ring-1 transition",
          mine
            ? "rounded-br-md bg-gradient-to-br from-emerald-600 to-emerald-700 text-white ring-emerald-700/30 dark:from-emerald-700 dark:to-emerald-800"
            : "rounded-bl-md bg-chat-bubbleOther text-slate-900 ring-black/5 dark:text-slate-100 dark:ring-white/10"
        )}
      >
        {!mine && (
          <p className="mb-1 text-[11px] font-semibold uppercase tracking-wide text-emerald-700/90 dark:text-emerald-300/90">
            {isPublicUser(message.sender) ? message.sender.name : "User"}
          </p>
        )}

        {message.type === "image" && message.mediaUrl && (
          <a
            href={message.mediaUrl}
            target="_blank"
            rel="noreferrer"
            className="mb-2 block overflow-hidden rounded-xl ring-1 ring-black/5 transition group-hover/message:ring-black/10 dark:ring-white/10"
          >
            <img src={message.mediaUrl} alt="" className="max-h-64 w-full object-cover" loading="lazy" />
          </a>
        )}

        {(message.type === "file" || message.type === "pdf") && message.mediaUrl && (
          <a
            href={message.mediaUrl}
            target="_blank"
            rel="noreferrer"
            className={cn(
              "mb-2 flex items-center gap-2 rounded-xl border px-3 py-2 text-sm transition hover:opacity-95",
              mine ? "border-white/20 bg-white/10" : "border-slate-200 bg-white dark:border-slate-600 dark:bg-slate-800"
            )}
          >
            {message.type === "pdf" ? (
              <FileText className="h-5 w-5 shrink-0 opacity-90" />
            ) : (
              <ImageIcon className="h-5 w-5 shrink-0 opacity-90" />
            )}
            <span className="truncate">{message.fileName || "File"}</span>
          </a>
        )}

        {message.type === "text" && message.content && (
          <p className="whitespace-pre-wrap text-[0.9375rem] leading-relaxed">{message.content}</p>
        )}

        <div
          className={cn(
            "mt-1.5 flex items-center justify-end gap-1 text-[10px] tabular-nums",
            mine ? "text-emerald-100/90" : "text-slate-500 dark:text-slate-400"
          )}
        >
          <span>{formatMsgTime(message.createdAt)}</span>
          {mine && (
            <span className="inline-flex items-center" title={readByOther ? "Read" : "Sent"}>
              {readByOther ? <CheckCheck className="h-4 w-4" /> : <Check className="h-4 w-4 opacity-80" />}
            </span>
          )}
        </div>
      </div>
    </motion.div>
  );
}

function propsEqual(prev: MessageBubbleProps, next: MessageBubbleProps) {
  if (prev.mine !== next.mine || prev.otherUserId !== next.otherUserId) return false;
  if (prev.message._id !== next.message._id) return false;
  if (prev.message.content !== next.message.content) return false;
  if (prev.message.createdAt !== next.message.createdAt) return false;
  if (JSON.stringify(prev.message.readBy) !== JSON.stringify(next.message.readBy)) return false;
  return true;
}

export const MessageBubble = memo(MessageBubbleInner, propsEqual);
