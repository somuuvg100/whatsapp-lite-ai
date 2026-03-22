import mongoose from "mongoose";
import { Conversation } from "../../models/Conversation.js";
import { Message } from "../../models/Message.js";
import { ApiError } from "../../utils/ApiError.js";
import { assertParticipant } from "../conversationService.js";
import { config } from "../../config/index.js";

export type RagSearchResult = {
  answer: string;
  sources: { messageId: string; excerpt: string; createdAt: Date }[];
  model?: string;
};

function scoreSnippet(query: string, text: string): number {
  const q = query.toLowerCase().split(/\s+/).filter(Boolean);
  const t = text.toLowerCase();
  let s = 0;
  for (const w of q) {
    if (t.includes(w)) s += 1;
  }
  return s;
}

async function openaiChat(system: string, user: string): Promise<string> {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${config.openaiApiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      messages: [
        { role: "system", content: system },
        { role: "user", content: user },
      ],
      temperature: 0.3,
    }),
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`OpenAI error: ${res.status} ${errText}`);
  }
  const data = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  return data.choices?.[0]?.message?.content?.trim() ?? "";
}

export async function ragSearch(params: {
  userId: string;
  query: string;
  conversationId?: string;
}): Promise<RagSearchResult> {
  const { userId, query, conversationId } = params;

  let convIds: mongoose.Types.ObjectId[];

  if (conversationId) {
    if (!mongoose.isValidObjectId(conversationId)) throw ApiError.badRequest("Invalid conversationId");
    const conv = await Conversation.findById(conversationId);
    if (!conv) throw ApiError.notFound("Conversation not found");
    assertParticipant(conv, userId);
    convIds = [conv._id];
  } else {
    const convs = await Conversation.find({ participants: userId }).select("_id").lean();
    convIds = convs.map((c) => c._id as mongoose.Types.ObjectId);
  }

  if (convIds.length === 0) {
    return {
      answer: "No conversations found to search.",
      sources: [],
    };
  }

  const recent = await Message.find({ conversation: { $in: convIds } })
    .sort({ createdAt: -1 })
    .limit(200)
    .populate("sender", "name")
    .lean();

  const ranked = recent
    .map((m) => {
      const text = [m.content, m.fileName].filter(Boolean).join(" ");
      return { m, score: scoreSnippet(query, text) };
    })
    .sort((a, b) => b.score - a.score)
    .slice(0, 12);

  const sources = ranked.map((r) => ({
    messageId: String(r.m._id),
    excerpt: (r.m.content || r.m.fileName || "").slice(0, 280),
    createdAt: r.m.createdAt as Date,
  }));

  const contextBlock = ranked
    .map((r) => {
      const sender = (r.m.sender as { name?: string })?.name ?? "User";
      const line = [r.m.content, r.m.mediaUrl ? `[media]` : ""].filter(Boolean).join(" ");
      return `- (${sender}): ${line}`;
    })
    .join("\n");

  if (!config.openaiApiKey) {
    return {
      answer:
        "OpenAI is not configured (set OPENAI_API_KEY). Here are the most relevant lines we found:\n\n" +
        (contextBlock || "(no strong keyword matches)"),
      sources,
    };
  }

  const system =
    "You are a helpful assistant. Answer using ONLY the provided chat excerpts. If unsure, say you don't know.";
  const userPrompt = `Question: ${query}\n\nChat excerpts:\n${contextBlock || "(empty)"}`;

  const answer = await openaiChat(system, userPrompt);

  return {
    answer,
    sources,
    model: "gpt-4o-mini",
  };
}
