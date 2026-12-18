import { useEffect, useMemo, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import { chatApi, API_URL } from '../services/api';
import type { AuthSession } from '../models/auth';
import type { ApiMessage, Conversation, TabId } from '../models/chat';
import { createDemoChatData } from '../config/demoChatData';

export function useChatController(session: AuthSession) {
  const demoData = useMemo(() => createDemoChatData(session.user), [session.user]);
  const [tab, setTab] = useState<TabId>('chats');
  const [users, setUsers] = useState<AuthSession['user'][]>(demoData.people);
  const [conversations, setConversations] = useState<Conversation[]>(demoData.conversations);
  const [active, setActive] = useState<Conversation | null>(null);
  const [messages, setMessages] = useState<ApiMessage[]>([]);
  const [typing, setTyping] = useState(false);
  const socket = useRef<Socket | null>(null);

  useEffect(() => {
    socket.current = io(API_URL, { auth: { token: session.token } });
    Promise.all([chatApi.users(session.token), chatApi.conversations(session.token)]).then(([nextUsers, nextConversations]) => {
      if (nextUsers.length) setUsers(nextUsers);
      if (nextConversations.length) setConversations(nextConversations);
    }).catch(() => {
      // Keep the seeded conversations available when the API is offline or empty.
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
    const selectedUser = users.find((user) => user._id === userId || user.id === userId)
      ?? conversations.flatMap((conversation) => conversation.participants).find((user) => user._id === userId || user.id === userId);
    const isFreshDemo = selectedUser?.name === 'Liam Chen';
    if (userId.startsWith('demo-')) {
      const demoConversation = conversations.find((conversation) => conversation.participants.some((user) => user._id === userId));
      if (demoConversation) {
        const freshConversation = isFreshDemo ? { ...demoConversation, lastMessage: null } : demoConversation;
        setActive(freshConversation);
        setMessages(freshConversation.lastMessage ? [freshConversation.lastMessage] : []);
      }
      return;
    }
    const conversation = await chatApi.createConversation(userId, session.token);
    const freshConversation = isFreshDemo ? { ...conversation, lastMessage: null } : conversation;
    setActive(freshConversation);
    socket.current?.emit('conversation:join', conversation._id);
    const nextMessages = isFreshDemo ? [] : await chatApi.messages(conversation._id, session.token);
    setMessages(nextMessages);
    await chatApi.markRead(conversation._id, session.token);
  }

  async function sendMessage(text: string, image?: string) {
    if (!active || (!text.trim() && !image)) return;
    if (active._id.startsWith('demo-')) {
      const message: ApiMessage = { _id: `demo-message-${Date.now()}`, conversationKey: active._id, sender: session.user, text, image, type: image ? 'image' : 'text', readBy: [session.user.id], createdAt: new Date().toISOString() };
      setMessages((current) => [...current, message]);
      setConversations((current) => current.map((conversation) => conversation._id === active._id ? { ...conversation, lastMessage: message } : conversation));
      return;
    }
    await chatApi.sendMessage(active._id, { text, image }, session.token);
    socket.current?.emit('typing', { conversationId: active._id, typing: false });
  }

  function setTypingState(value: boolean) {
    if (active) socket.current?.emit('typing', { conversationId: active._id, typing: value });
  }

  const otherUser = useMemo(() => active?.participants.find((user) => user._id !== session.user.id), [active, session.user.id]);
  return { tab, setTab, users, conversations, active, setActive, messages, typing, otherUser, openConversation, sendMessage, setTypingState };
}
