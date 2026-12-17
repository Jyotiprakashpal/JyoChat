import type { AuthUser } from './auth';

export interface ApiMessage {
  _id: string;
  conversationKey: string;
  sender: AuthUser;
  text: string;
  image?: string;
  type: 'text' | 'image';
  readBy: string[];
  createdAt: string;
}

export interface Conversation {
  _id: string;
  participants: AuthUser[];
  lastMessage?: ApiMessage | null;
}

export type TabId = 'chats' | 'contacts' | 'settings';
