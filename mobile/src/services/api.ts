import type { AuthSession } from '../models/auth';
import type { ApiMessage, Conversation } from '../models/chat';

// The connected device is a physical Android phone, so it cannot use the
// emulator-only 10.0.2.2 alias. Use the development machine's Wi-Fi address.
export const API_URL = 'http://192.168.77.252:5000';

async function request<T>(path: string, options: RequestInit = {}, token?: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...options,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    },
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.message || 'Request failed');
  return body;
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
