import { API_BASE_URL, API_ENDPOINTS } from "../config/endpoints";

export interface AuthUser {
  id: string;
  _id: string;
  name: string;
  email: string;
  avatar?: string;
  status?: string;
  isOnline?: boolean;
  lastSeen?: string;
}

export interface AuthSession {
  token: string;
  user: AuthUser;
}

export interface SyncedContact {
  id: string;
  name: string;
  email: string;
  registered: boolean;
  registeredUserId?: string;
  contactId?: string;
  isCurrentUser?: boolean;
  avatar?: string;
  isOnline?: boolean;
  lastSeen?: string;
}

export interface ApiConversation {
  _id: string;
  participants: AuthUser[];
  lastMessage?: ApiMessage | null;
}

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
  hasMore: boolean;
}

export interface ApiMessage {
  _id: string;
  conversationKey: string;
  sender: AuthUser;
  text?: string;
  image?: string;
  type?: string;
  createdAt: string;
}

async function request<T>(path: string, options: RequestInit, timeoutMs = 15_000): Promise<T> {
  let response: Response;
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), timeoutMs);
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      signal: controller.signal,
      headers: { "Content-Type": "application/json", ...(options.headers || {}) },
    });
  } catch (error) {
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new Error("JyoChat took too long to respond. Please try again.");
    }
    throw new Error("Unable to connect to JyoChat. Check your internet connection and try again.");
  } finally {
    window.clearTimeout(timeout);
  }

  const raw = await response.text();
  let body: (T & { message?: string }) | null = null;
  if (raw.trim()) {
    try {
      body = JSON.parse(raw) as T & { message?: string };
    } catch {
      throw new Error(response.ok ? "The server returned an invalid response." : `JyoChat server error (${response.status}).`);
    }
  }

  if (!response.ok) throw new Error(body?.message || `Request failed (${response.status}).`);
  if (!body) throw new Error("The server returned an empty response.");
  return body as T;
}

export const authApi = {
  // Render may need time to wake the backend before the first authentication request.
  login: (email: string, password: string) => request<AuthSession>(API_ENDPOINTS.auth.login, { method: "POST", body: JSON.stringify({ email, password }) }, 30_000),
  register: (name: string, email: string, password: string) => request<AuthSession>(API_ENDPOINTS.auth.register, { method: "POST", body: JSON.stringify({ name, email, password }) }, 30_000),
  google: (credential: string) => request<AuthSession>("/api/auth/google", { method: "POST", body: JSON.stringify({ credential }) }, 30_000),
};

export const profileApi = {
  update: (token: string, profile: { name?: string; avatar?: string }) => request<AuthUser>(API_ENDPOINTS.profile, { method: "PATCH", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(profile) }),
};

export const contactsApi = {
  list: (token: string) => request<SyncedContact[]>(API_ENDPOINTS.contacts.list, { method: "GET", headers: { Authorization: `Bearer ${token}` } }),
  sync: (token: string, contacts: Array<{ name: string; email: string }>) => request<SyncedContact[]>(API_ENDPOINTS.contacts.sync, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ contacts }) }),
  update: (token: string, contactId: string, contact: { name: string; email: string }) => request<SyncedContact>(API_ENDPOINTS.contacts.update(contactId), { method: "PATCH", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(contact) }),
};

export const conversationsApi = {
  list: (token: string, cursor?: string | null) => request<CursorPage<ApiConversation>>(`/api/conversations?limit=50${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`, { method: "GET", headers: { Authorization: `Bearer ${token}` } }),
  create: (token: string, userId: string) => request<ApiConversation>("/api/conversations", { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify({ userId }) }),
  messages: (token: string, conversationId: string, cursor?: string | null) => request<CursorPage<ApiMessage>>(`/api/conversations/${encodeURIComponent(conversationId)}/messages?limit=50${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ""}`, { method: "GET", headers: { Authorization: `Bearer ${token}` } }),
  send: (token: string, conversationId: string, message: { text?: string; image?: string }) => request<ApiMessage>(`/api/conversations/${encodeURIComponent(conversationId)}/messages`, { method: "POST", headers: { Authorization: `Bearer ${token}` }, body: JSON.stringify(message) }),
  read: (token: string, conversationId: string) => request<{ ok: boolean }>(`/api/conversations/${encodeURIComponent(conversationId)}/read`, { method: "PATCH", headers: { Authorization: `Bearer ${token}` } }),
};
