import { useEffect, useMemo, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { chatApi, API_URL } from '../services/api';
import type { AuthSession } from '../models/auth';
import type { ApiMessage, Conversation, TabId } from '../models/chat';

export function useChatController(session: AuthSession) {
  const [tab, setTab] = useState<TabId>('chats');
  const [users, setUsers] = useState<AuthSession['user'][]>([]);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [active, setActive] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ApiMessage[]>([]);
  const [typing, setTyping] = useState(false);
  const socket = useRef<Socket | null>(null);

  useEffect(() => {
    socket.current = io(API_URL, { auth: { token: session.token } });
    Promise.all([chatApi.users(session.token), chatApi.conversations(session.token)]).then(([nextUsers, nextConversations]) => {
      setUsers(nextUsers);
      setConversations(nextConversations);
    });
    socket.current.on('message:new', (message: ApiMessage) => {
      if (active?._id === message.conversationKey) setMessages((current) => [...current, message]);
    });
    socket.current.on('typing', (event: { conversationId: string; typing: boolean }) => {
      if (active?._id === event.conversationId) setTyping(event.typing);
    });
    return () => {
      socket.current?.disconnect();
      socket.current = null;
    };
  }, [session.token, active?._id]);

  async function openConversation(userId: string) {
    const conversation = await chatApi.createConversation(userId, session.token);
    setActive(conversation);
    socket.current?.emit('conversation:join', conversation._id);
    const nextMessages = await chatApi.messages(conversation._id, session.token);
    setMessages(nextMessages);
    await chatApi.markRead(conversation._id, session.token);
  }

  async function sendMessage(text: string, image?: string) {
    if (!active || (!text.trim() && !image)) return;
    await chatApi.sendMessage(active._id, { text, image }, session.token);
    socket.current?.emit('typing', { conversationId: active._id, typing: false });
  }

  function setTypingState(value: boolean) {
    if (active) socket.current?.emit('typing', { conversationId: active._id, typing: value });
  }

  const otherUser = useMemo(() => active?.participants.find((user) => user._id !== session.user.id), [active, session.user.id]);
  return { tab, setTab, users, conversations, active, setActive, messages, typing, otherUser, openConversation, sendMessage, setTypingState };
}
