import { motion } from "framer-motion";
import { useAuthStore } from "@/store/authStore";
import { getOtherParticipant, useChatStore } from "@/store/chatStore";
import type { ConversationListItem } from "@/types";

type Props = {
  conversationId: string | null;
  conversation: ConversationListItem | undefined;
};

export function TypingIndicator({ conversationId, conversation }: Props) {
  const user = useAuthStore((s) => s.user);
  const typing = useChatStore((s) => (conversationId ? s.typingByConversation[conversationId] : undefined));

  if (!typing?.typing || typing.userId === user?.id || !conversationId || !conversation) return null;

  const other =
    conversation.type === "direct" && user
      ? getOtherParticipant(conversation, user.id)
      : conversation.participants.find((p) => p.id === typing.userId);

  const label = other?.name ?? "Someone";

  return (
    <div className="shrink-0 border-t border-chat-border/80 bg-chat-bg/90 px-4 py-2.5 text-xs text-slate-600 backdrop-blur dark:bg-slate-950/40 dark:text-slate-300">
      <div className="mx-auto flex max-w-3xl items-center gap-2">
        <span className="font-semibold text-emerald-700 dark:text-emerald-300">{label}</span>
        <span className="text-slate-500 dark:text-slate-400">is typing</span>
        <span className="inline-flex gap-1 pl-1">
          {[0, 1, 2].map((i) => (
            <motion.span
              key={i}
              className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500"
              animate={{ opacity: [0.35, 1, 0.35], y: [0, -2, 0] }}
              transition={{ duration: 0.9, repeat: Infinity, delay: i * 0.12, ease: "easeInOut" }}
            />
          ))}
        </span>
      </div>
    </div>
  );
}
