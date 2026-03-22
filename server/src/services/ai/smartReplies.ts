import mongoose from "mongoose";
import { Conversation } from "../../models/Conversation.js";
import { Message } from "../../models/Message.js";
import { ApiError } from "../../utils/ApiError.js";
import { assertParticipant } from "../conversationService.js";
import { config } from "../../config/index.js";

export type SmartRepliesResult = { suggestions: string[] };

async function openaiSuggestions(context: string): Promise<string[]> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.openaiApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content:
            "Reply with exactly 3 short suggested replies for the user to send next. JSON array of 3 strings only, no markdown.",
        },
        { role: "user", content: `Conversation context:\n${context}\n\nProduce: ["...","...","..."]` },
      ],
      temperature: 0.7,
    }),
  });
  if (!res.ok) throw new Error(await res.text());
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const raw = data.choices?.[0]?.message?.content?.trim() ?? "[]";
  try {
    const parsed = JSON.parse(raw) as unknown;
    if (Array.isArray(parsed)) {
      return parsed.filter((x) => typeof x === "string").slice(0, 3) as string[];
    }
  } catch {
    /* fall through */
  }
  return ["Sounds good!", "Let me check.", "I'll get back to you."];
}

export async function smartReplies(params: {
  userId: string;
  conversationId: string;
  lastMessages: { role: "user" | "assistant"; content: string }[];
}): Promise<SmartRepliesResult> {
  const { userId, conversationId, lastMessages } = params;
  if (!mongoose.isValidObjectId(conversationId)) throw ApiError.badRequest("Invalid conversationId");

  const conv = await Conversation.findById(conversationId);
  if (!conv) throw ApiError.notFound("Conversation not found");
  assertParticipant(conv, userId);

  const recent = await Message.find({ conversation: conv._id })
    .sort({ createdAt: -1 })
    .limit(30)
    .populate("sender", "name")
    .lean();

  const lines = recent
    .reverse()
    .map((m) => {
      const name = (m.sender as { name?: string })?.name ?? "User";
      return `${name}: ${m.content || m.fileName || "[media]"}`;
    })
    .join("\n");

  const extra = lastMessages.map((m) => `${m.role}: ${m.content}`).join("\n");
  const context = [lines, extra].filter(Boolean).join("\n\n");

  if (!config.openaiApiKey) {
    return {
      suggestions: ["Thanks!", "Got it — will do.", "Can we schedule a quick call?"],
    };
  }

  const suggestions = await openaiSuggestions(context.slice(0, 12000));
  return { suggestions: suggestions.length ? suggestions : ["Okay", "Thanks", "Sounds good"] };
}
