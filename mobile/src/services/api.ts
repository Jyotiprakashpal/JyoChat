import type { AuthSession } from '../models/auth';
import type { ApiMessage, Conversation } from '../models/chat';

// The mobile app uses the deployed backend in every build.
export const API_URL = 'https://jyochat.onrender.com';

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new Error('Unable to connect to JyoChat. Check your internet connection and try again.');
  }

  const raw = await response.text();
  let body: T & { message?: string } | null = null;
  if (raw.trim()) {
    try {
      body = JSON.parse(raw) as T & { message?: string };
    } catch {
      if (!response.ok) throw new Error(`JyoChat server error (${response.status}). Please try again.`);
      throw new Error('The server returned an invalid response. Please try again.');
    }
  }

  if (!response.ok) throw new Error(body?.message || `Request failed (${response.status})`);
  if (!body) throw new Error('The server returned an empty response. Please try again.');
  return body as T;
}

export const authApi = {
  login: (email: string, password: string) => request<AuthSession>('/api/auth/login', { method: 'POST', body: JSON.stringify({ email, password }) }),
  register: (name: string, email: string, password: string) => request<AuthSession>('/api/auth/register', { method: 'POST', body: JSON.stringify({ name, email, password }) }),
};

export const chatApi = {
  users: (token: string) => request<AuthSession['user'][]>('/api/users', {}, token),
  conversations: (token: string) => request<Conversation[]>('/api/conversations', {}, token),
  createConversation: (userId: string, token: string) => request<Conversation>('/api/conversations', { method: 'POST', body: JSON.stringify({ userId }) }, token),
  messages: (conversationId: string, token: string) => request<ApiMessage[]>(`/api/conversations/${conversationId}/messages`, {}, token),
  sendMessage: (conversationId: string, payload: { text?: string; image?: string }, token: string) => request<ApiMessage>(`/api/conversations/${conversationId}/messages`, { method: 'POST', body: JSON.stringify(payload) }, token),
  markRead: (conversationId: string, token: string) => request(`/api/conversations/${conversationId}/read`, { method: 'PATCH' }, token),
};
