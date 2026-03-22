/**
 * Future: LangChain + FAISS / vector store
 *
 * Recommended production path:
 * - On each new text message, compute embedding (OpenAI `text-embedding-3-small`)
 * - Upsert into a vector index (FAISS on disk, or MongoDB Atlas Vector Search)
 * - RAG query: embed question → similarity search → LLM with top-k chunks
 *
 * The current `ragSearch` service uses lexical scoring + LLM as an MVP without extra infra.
 */

export const EMBEDDING_MODEL = "text-embedding-3-small";
