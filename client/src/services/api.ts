import { useAuthStore } from "@/store/authStore";
import type { Message } from "@/types";
import { normalizeConversation, normalizeMessage, normalizeUser } from "@/utils/normalize";

export function getApiBase(): string {
  const v = import.meta.env.VITE_API_URL?.trim();
  return v ? v.replace(/\/$/, "") : "";
}

function parseJson(text: string): Record<string, unknown> {
  if (!text) return {};
  try {
    return JSON.parse(text) as Record<string, unknown>;
  } catch {
    return { error: text.slice(0, 200) };
  }
}

function handleUnauthorizedIfNeeded(status: number) {
  if (status !== 401) return;
  const hadToken = !!useAuthStore.getState().token;
  if (!hadToken) return;
  useAuthStore.getState().clearSession();
  if (
    typeof window !== "undefined" &&
    !window.location.pathname.startsWith("/login") &&
    !window.location.pathname.startsWith("/register")
  ) {
    window.location.assign("/login");
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = useAuthStore.getState().token;
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  if (init.body && !(init.body instanceof FormData) && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }
  if (token) headers.set("Authorization", `Bearer ${token}`);

  const res = await fetch(`${getApiBase()}${path}`, { ...init, headers });
  const text = await res.text();
  const data = parseJson(text);

  if (!res.ok) {
    handleUnauthorizedIfNeeded(res.status);
    const err = (data.error as string) || res.statusText || "Request failed";
    throw new Error(err);
  }
  return data as T;
}

export const api = {
  me: async () => {
    const data = await request<{ user: Record<string, unknown> }>("/api/auth/me");
    return { user: normalizeUser(data.user) };
  },

  register: async (body: { email: string; password: string; name: string }) => {
    const data = await request<{ token: string; user: Record<string, unknown> }>("/api/auth/register", {
      method: "POST",
      body: JSON.stringify(body),
    });
    return { token: data.token, user: normalizeUser(data.user) };
  },

  login: async (body: { email: string; password: string }) => {
    const data = await request<{ token: string; user: Record<string, unknown> }>("/api/auth/login", {
      method: "POST",
      body: JSON.stringify(body),
    });
    return { token: data.token, user: normalizeUser(data.user) };
  },

  forgotPassword: async (email: string) => {
    return request<{ message: string; devResetToken?: string }>("/api/auth/forgot-password", {
      method: "POST",
      body: JSON.stringify({ email }),
    });
  },

  resetPassword: async (token: string, password: string) => {
    return request<{ message: string }>("/api/auth/reset-password", {
      method: "POST",
      body: JSON.stringify({ token, password }),
    });
  },

  searchUsers: async (q: string) => {
    const data = await request<{ users: Record<string, unknown>[] }>(`/api/users/search?q=${encodeURIComponent(q)}`);
    return { users: data.users.map((u) => normalizeUser(u)) };
  },

  conversations: async () => {
    const data = await request<{ conversations: Record<string, unknown>[] }>("/api/conversations");
    return { conversations: data.conversations.map((c) => normalizeConversation(c)) };
  },

  createDirect: async (userId: string) => {
    const data = await request<{ conversation: Record<string, unknown> }>("/api/conversations/direct", {
      method: "POST",
      body: JSON.stringify({ userId }),
    });
    return { conversation: normalizeConversation(data.conversation) };
  },

  createGroup: async (name: string, participantIds: string[]) => {
    const data = await request<{ conversation: Record<string, unknown> }>("/api/conversations/group", {
      method: "POST",
      body: JSON.stringify({ name, participantIds }),
    });
    return { conversation: normalizeConversation(data.conversation) };
  },

  messages: async (conversationId: string, params?: { limit?: number; before?: string }) => {
    const sp = new URLSearchParams();
    if (params?.limit) sp.set("limit", String(params.limit));
    if (params?.before) sp.set("before", params.before);
    const q = sp.toString();
    const data = await request<{ messages: Record<string, unknown>[] }>(
      `/api/conversations/${conversationId}/messages${q ? `?${q}` : ""}`
    );
    return { messages: data.messages.map((m) => normalizeMessage(m)) };
  },

  sendMessage: async (
    conversationId: string,
    body: {
      content?: string;
      type?: Message["type"];
      mediaUrl?: string;
      fileName?: string;
      mimeType?: string;
    }
  ) => {
    const data = await request<{ message: Record<string, unknown> }>(`/api/conversations/${conversationId}/messages`, {
      method: "POST",
      body: JSON.stringify(body),
    });
    return { message: normalizeMessage(data.message) };
  },

  markRead: (conversationId: string, messageIds: string[]) =>
    request<{ ok: boolean }>(`/api/conversations/${conversationId}/messages/read`, {
      method: "POST",
      body: JSON.stringify({ messageIds }),
    }),

  uploadFile: async (conversationId: string, file: File) => {
    const token = useAuthStore.getState().token;
    const fd = new FormData();
    fd.append("file", file);
    const res = await fetch(`${getApiBase()}/api/conversations/${conversationId}/messages/upload`, {
      method: "POST",
      headers: token ? { Authorization: `Bearer ${token}` } : undefined,
      body: fd,
    });
    const text = await res.text();
    const data = parseJson(text) as { message?: Record<string, unknown>; error?: string };

    if (!res.ok) {
      handleUnauthorizedIfNeeded(res.status);
      throw new Error(data.error || "Upload failed");
    }
    return { message: normalizeMessage(data.message as Record<string, unknown>) };
  },

  rag: (query: string, conversationId?: string) =>
    request<{ answer: string; sources: { messageId: string; excerpt: string; createdAt: string }[] }>(
      "/api/ai/rag",
      { method: "POST", body: JSON.stringify({ query, conversationId }) }
    ),

  smartReplies: (conversationId: string, lastMessages?: { role: "user" | "assistant"; content: string }[]) =>
    request<{ suggestions: string[] }>("/api/ai/smart-replies", {
      method: "POST",
      body: JSON.stringify({ conversationId, lastMessages }),
    }),

  summarize: (conversationId: string) =>
    request<{ summary: string; bullets: string[] }>("/api/ai/summarize", {
      method: "POST",
      body: JSON.stringify({ conversationId }),
    }),
};
