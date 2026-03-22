import mongoose from "mongoose";
import { Conversation } from "../../models/Conversation.js";
import { Message } from "../../models/Message.js";
import { ApiError } from "../../utils/ApiError.js";
import { assertParticipant } from "../conversationService.js";
import { config } from "../../config/index.js";

export type SummarizeResult = {
  summary: string;
  bullets: string[];
  model?: string;
};

async function openaiSummarize(text: string): Promise<{ summary: string; bullets: string[] }> {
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
            'Summarize the chat. Respond as JSON: {"summary":"...","bullets":["...","..."]} bullets max 6.',
        },
        { role: "user", content: text.slice(0, 24000) },
      ],
      temperature: 0.2,
    }),
  });
  if (!res.ok) throw new Error(await res.text());
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const raw = data.choices?.[0]?.message?.content?.trim() ?? "{}";
  try {
    const parsed = JSON.parse(raw) as { summary?: string; bullets?: string[] };
    return {
      summary: parsed.summary ?? "",
      bullets: Array.isArray(parsed.bullets) ? parsed.bullets : [],
    };
  } catch {
    return { summary: raw, bullets: [] };
  }
}

export async function summarizeConversation(params: {
  userId: string;
  conversationId: string;
}): Promise<SummarizeResult> {
  const { userId, conversationId } = params;
  if (!mongoose.isValidObjectId(conversationId)) throw ApiError.badRequest("Invalid conversationId");

  const conv = await Conversation.findById(conversationId);
  if (!conv) throw ApiError.notFound("Conversation not found");
  assertParticipant(conv, userId);

  const msgs = await Message.find({ conversation: conv._id })
    .sort({ createdAt: 1 })
    .limit(400)
    .populate("sender", "name")
    .lean();

  const transcript = msgs
    .map((m) => {
      const name = (m.sender as { name?: string })?.name ?? "User";
      return `${name}: ${m.content || m.fileName || "[media]"}`;
    })
    .join("\n");

  if (!transcript.trim()) {
    return { summary: "No messages yet.", bullets: [] };
  }

  if (!config.openaiApiKey) {
    return {
      summary: "Set OPENAI_API_KEY to enable AI summarization.",
      bullets: ["AI features require configuration"],
    };
  }

  const { summary, bullets } = await openaiSummarize(transcript);
  return { summary, bullets, model: "gpt-4o-mini" };
}
