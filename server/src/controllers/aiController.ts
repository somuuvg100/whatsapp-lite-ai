import type { AuthedRequest } from "../middleware/auth.js";
import type { Response } from "express";
import { ApiError } from "../utils/ApiError.js";
import { ragSearch } from "../services/rag/ragSearch.js";
import { smartReplies } from "../services/ai/smartReplies.js";
import { summarizeConversation } from "../services/ai/summarize.js";

/**
 * RAG chat search — wired in Phase "Add RAG"; requires OPENAI_API_KEY + index pipeline.
 */
export async function postRagQuery(req: AuthedRequest, res: Response) {
  const { query, conversationId } = req.body as { query?: string; conversationId?: string };
  if (!query?.trim()) throw ApiError.badRequest("query required");

  const result = await ragSearch({
    userId: req.userId!,
    query: query.trim(),
    conversationId,
  });
  return res.json(result);
}

export async function postSmartReplies(req: AuthedRequest, res: Response) {
  const { conversationId, lastMessages } = req.body as {
    conversationId?: string;
    lastMessages?: { role: "user" | "assistant"; content: string }[];
  };
  if (!conversationId) throw ApiError.badRequest("conversationId required");

  const result = await smartReplies({
    userId: req.userId!,
    conversationId,
    lastMessages: lastMessages ?? [],
  });
  return res.json(result);
}

export async function postSummarize(req: AuthedRequest, res: Response) {
  const { conversationId } = req.body as { conversationId?: string };
  if (!conversationId) throw ApiError.badRequest("conversationId required");

  const result = await summarizeConversation({
    userId: req.userId!,
    conversationId,
  });
  return res.json(result);
}
