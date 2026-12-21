import { useEffect, useMemo, useRef, useState } from "react";
import { contactsApi, conversationsApi, profileApi, type ApiConversation, type ApiMessage, type AuthSession, type SyncedContact } from "../services/api";
import { API_BASE_URL } from "../config/endpoints";
import { io, type Socket } from "socket.io-client";
import {
  messagePreview,
  type ChatFilter,
  type ChatTheme,
  type Contact,
  type Conversation,
  type Message,
  type MessageQuote,
  type ReactionEmoji,
  type TabId,
} from "../models/chat";

// MVC Controller: owns presentation state and user actions; it renders no UI.
export function useChatController(initialSession?: AuthSession | null) {
  const initialUser = initialSession?.user;
  const [profile, setProfile] = useState({
    name: "Jordan Lee",
    email: "jordan@example.com",
    about: "Available and happy to chat.",
    avatarUrl: "",
  });
  const [profileDraft, setProfileDraft] = useState(profile);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [profileImageError, setProfileImageError] = useState("");
  const [profileImageLoading, setProfileImageLoading] = useState(false);
  const [profileSaving, setProfileSaving] = useState(false);
  const [profileSaveError, setProfileSaveError] = useState("");
  const profileImageRequest = useRef(0);

  useEffect(() => {
    if (!initialUser) return;
    const nextProfile = {
      name: initialUser.name || "JyoChat user",
      email: initialUser.email || "",
      about: "Available and happy to chat.",
      avatarUrl: initialUser.avatar || "",
    };
    setProfile(nextProfile);
    setProfileDraft(nextProfile);
  }, [initialUser?.id, initialUser?.name, initialUser?.email, initialUser?.avatar]);

  const [activeConversationId, setActiveConversationId] = useState("");
  const [conversationList, setConversationList] = useState<Conversation[]>([]);
  const [conversationLoading, setConversationLoading] = useState(true);
  const [conversationLoadingMore, setConversationLoadingMore] = useState(false);
  const [conversationHasMore, setConversationHasMore] = useState(false);
  const conversationLoadedRef = useRef(false);
  const conversationCursorRef = useRef<string | null>(null);
  // Contacts come from locally saved Gmail addresses and the sync API.
  const [contactList, setContactList] = useState<Contact[]>([]);
  const [activeTab, setActiveTab] = useState<TabId>("chats");
  const [query, setQuery] = useState("");
  const [chatFilter, setChatFilter] = useState<ChatFilter>("all");
  const [draft, setDraft] = useState("");
  const [editingMessageId, setEditingMessageId] = useState<string | null>(null);
  const [editDraft, setEditDraft] = useState("");
  const [replyTo, setReplyTo] = useState<MessageQuote | null>(null);
  const [forwardSource, setForwardSource] = useState<Message | null>(null);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [pendingAttachment, setPendingAttachment] = useState<Message["attachment"] | null>(null);
  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const recordingChunksRef = useRef<Blob[]>([]);
  const recordingTimerRef = useRef<number | null>(null);
  const recordingSecondsRef = useRef(0);
  const cancelRecordingRef = useRef(false);
  const [messages, setMessages] = useState<Record<string, Message[]>>({});
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [messagesLoadingMore, setMessagesLoadingMore] = useState(false);
  const messagesLoadedRef = useRef(false);
  const messageCursorRef = useRef<Record<string, string | null>>({});
  const messageHasMoreRef = useRef<Record<string, boolean>>({});
  const [darkMode, setDarkMode] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showNewChat, setShowNewChat] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [groupStep, setGroupStep] = useState<1 | 2>(1);
  const [selectedMemberIds, setSelectedMemberIds] = useState<Set<string>>(() => new Set());
  const [groupName, setGroupName] = useState("");
  const [groupAvatarUrl, setGroupAvatarUrl] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [mobileChatOpen, setMobileChatOpen] = useState(false);
  const [chatThemes, setChatThemes] = useState<Partial<Record<string, ChatTheme>>>({});
  const [mutedConversationIds, setMutedConversationIds] = useState<Set<string>>(
    () => new Set<string>(),
  );
  const [blockedConversationIds, setBlockedConversationIds] = useState<Set<string>>(() => new Set());
  const [customLists, setCustomLists] = useState<Array<{ id: `list-${string}`; name: string; color: string; memberIds: string[] }>>([]);
  const [showListBuilder, setShowListBuilder] = useState(false);
  const [listBuilderStep, setListBuilderStep] = useState<1 | 2>(1);
  const [listName, setListName] = useState("");
  const [listColor, setListColor] = useState("indigo");
  const [listMemberIds, setListMemberIds] = useState<Set<string>>(() => new Set());
  const [chatSearchOpen, setChatSearchOpen] = useState(false);
  const [chatSearch, setChatSearch] = useState("");
  const [callMode, setCallMode] = useState<"voice" | "video" | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [showBlockConfirm, setShowBlockConfirm] = useState(false);
  const [showMedia, setShowMedia] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<number | null>(null);
  const sendingMessageRef = useRef(false);
  const socketRef = useRef<Socket | null>(null);
  const activeConversationIdRef = useRef("");

  const savedContactsKey = initialSession?.user.id ? `jyochat.contacts.${initialSession.user.id}` : "jyochat.contacts.guest";

  function readSavedContacts() {
    try {
      const saved = window.localStorage.getItem(savedContactsKey);
      const parsed = saved ? JSON.parse(saved) : [];
      return Array.isArray(parsed) ? parsed as Contact[] : [];
    } catch {
      return [];
    }
  }

  function persistSavedContacts(saved: Contact[]) {
    window.localStorage.setItem(savedContactsKey, JSON.stringify(saved));
  }

  function applyRegisteredContact(contact: Contact, user?: SyncedContact): Contact {
    if (!user || user.registered === false) return { ...contact, registered: false, registeredUserId: undefined, isCurrentUser: false, presence: "offline", avatarUrl: "" };
    const registeredUserId = user.registeredUserId || user.id;
    const isCurrentUser = Boolean(
      user.isCurrentUser ||
      registeredUserId === initialSession?.user.id ||
      user.email?.trim().toLowerCase() === initialSession?.user.email?.trim().toLowerCase(),
    );
    return {
      ...contact,
      id: registeredUserId,
      contactId: user.contactId || contact.contactId,
      registered: true,
      registeredUserId,
      isCurrentUser,
      avatarUrl: user.avatar || (isCurrentUser ? profile.avatarUrl : contact.avatarUrl),
      presence: isCurrentUser || user.isOnline ? "online" : "offline",
      lastSeen: user.isOnline ? undefined : user.lastSeen ? new Date(user.lastSeen).toLocaleDateString() : undefined,
    };
  }

  async function syncSavedContacts(saved = readSavedContacts()) {
    if (!initialSession?.token) return;
    try {
      const syncedRows = saved.length
        ? await contactsApi.sync(initialSession.token, saved.map((contact) => ({ name: contact.name, email: contact.email || "" })))
        : await contactsApi.list(initialSession.token);
      const byEmail = new Map(syncedRows.map((row) => [row.email.toLowerCase(), row]));
      const synced = saved.map((contact) => {
        const email = (contact.email || "").trim().toLowerCase();
        const currentUserEmail = initialSession.user.email.trim().toLowerCase();
        const matchedUser = byEmail.get(email) || (email === currentUserEmail
          ? {
              id: initialSession.user.id,
              name: initialSession.user.name,
              email: initialSession.user.email,
              registered: true,
              registeredUserId: initialSession.user.id,
              isCurrentUser: true,
              avatar: initialSession.user.avatar,
              isOnline: initialSession.user.isOnline,
              lastSeen: initialSession.user.lastSeen,
            }
          : undefined);
        return applyRegisteredContact({
          ...contact,
          initials: contact.name.split(" ").slice(0, 2).map((word) => word[0]).join("").toUpperCase(),
          color: contact.color || "violet",
          presence: contact.presence || "offline",
        }, matchedUser);
      });
      persistSavedContacts(synced);
      setContactList(synced);
    } catch {
      // Keep locally saved contacts visible when the API is temporarily unavailable.
    }
  }

  useEffect(() => {
    const saved = readSavedContacts();
    setContactList((current) => [
      ...current.filter((contact) => !saved.some((savedContact) => savedContact.email?.toLowerCase() === contact.email?.toLowerCase())),
      ...saved,
    ]);
    void syncSavedContacts(saved);
  }, [savedContactsKey, initialSession?.token]);

  function apiMessageToMessage(message: ApiMessage): Message {
    const sentByMe = message.sender.id === initialSession?.user.id;
    return {
      id: message._id,
      sender: sentByMe ? "me" : "other",
      text: message.text || undefined,
      time: new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(new Date(message.createdAt)),
      status: sentByMe ? "read" : undefined,
      attachment: message.image ? { kind: "image", name: "Photo", meta: message.image } : undefined,
    };
  }

  function apiConversationToConversation(item: ApiConversation): Conversation | null {
    const other = item.participants.find((participant) => participant.id !== initialSession?.user.id);
    if (!other) return null;
    const last = item.lastMessage;
    const contact: Contact = {
      id: other.id,
      registeredUserId: other.id,
      name: other.name,
      email: other.email,
      initials: other.name.split(" ").slice(0, 2).map((word) => word[0]).join("").toUpperCase(),
      color: "violet",
      presence: other.isOnline ? "online" : "offline",
      lastSeen: other.isOnline ? undefined : other.lastSeen ? new Date(other.lastSeen).toLocaleDateString() : undefined,
      avatarUrl: other.avatar || "",
      registered: true,
    };
    return { id: item._id, contact, preview: last ? messagePreview(apiMessageToMessage(last)) : "Start a conversation", time: last ? apiMessageToMessage(last).time : "", unread: 0 };
  }

  useEffect(() => {
    if (!initialSession?.token) {
      setConversationLoading(false);
      return;
    }
    let cancelled = false;
    conversationLoadedRef.current = false;
    conversationCursorRef.current = null;
    setConversationHasMore(false);
    const refreshConversations = async () => {
      if (!conversationLoadedRef.current) setConversationLoading(true);
      try {
        const remote = await conversationsApi.list(initialSession.token);
        if (cancelled) return;
        const next = remote.items.map(apiConversationToConversation).filter((item): item is Conversation => Boolean(item));
        conversationCursorRef.current = remote.nextCursor;
        setConversationHasMore(remote.hasMore);
        // Do not let a slower initial refresh erase a conversation that the user
        // opened from Contacts while the request was in flight. The server will
        // include it after the first message is sent.
        const selectedId = activeConversationIdRef.current;
        setConversationList((current) => {
          const selectedLocal = current.find((item) => item.id === selectedId);
          if (selectedLocal && !next.some((item) => item.id === selectedId)) {
            return [selectedLocal, ...next];
          }
          return next;
        });
        setActiveConversationId((current) => {
          if (current && (next.some((item) => item.id === current) || current === selectedId)) return current;
          return next[0]?.id || "";
        });
        conversationLoadedRef.current = true;
      } catch {
        // Keep the last successful conversation state during temporary network failures.
      } finally {
        conversationLoadedRef.current = true;
        if (!cancelled) setConversationLoading(false);
      }
    };
    void refreshConversations();
    return () => { cancelled = true; };
  }, [initialSession?.token, initialSession?.user.id]);

  async function loadMoreConversations() {
    if (!initialSession?.token || !conversationHasMore || conversationLoadingMore || !conversationCursorRef.current) return;
    setConversationLoadingMore(true);
    try {
      const remote = await conversationsApi.list(initialSession.token, conversationCursorRef.current);
      const next = remote.items.map(apiConversationToConversation).filter((item): item is Conversation => Boolean(item));
      conversationCursorRef.current = remote.nextCursor;
      setConversationHasMore(remote.hasMore);
      setConversationList((current) => [...current, ...next.filter((item) => !current.some(({ id }) => id === item.id))]);
    } finally {
      setConversationLoadingMore(false);
    }
  }

  useEffect(() => {
    if (!initialSession?.token || !activeConversationId) {
      setMessagesLoading(false);
      return;
    }
    let cancelled = false;
    messagesLoadedRef.current = false;
    messageCursorRef.current[activeConversationId] = null;
    messageHasMoreRef.current[activeConversationId] = false;
    setMessages((current) => ({ ...current, [activeConversationId]: [] }));
    const refreshMessages = async () => {
      if (!messagesLoadedRef.current) setMessagesLoading(true);
      try {
        const remote = await conversationsApi.messages(initialSession.token, activeConversationId);
        if (!cancelled) {
          messageCursorRef.current[activeConversationId] = remote.nextCursor;
          messageHasMoreRef.current[activeConversationId] = remote.hasMore;
          setMessages((current) => ({ ...current, [activeConversationId]: remote.items.map(apiMessageToMessage) }));
          messagesLoadedRef.current = true;
        }
      } catch {
        // Keep the current thread visible when the server is temporarily unavailable.
      } finally {
        messagesLoadedRef.current = true;
        if (!cancelled) setMessagesLoading(false);
      }
    };
    void refreshMessages();
    void conversationsApi.read(initialSession.token, activeConversationId);
    return () => { cancelled = true; };
  }, [initialSession?.token, initialSession?.user.id, activeConversationId]);

  async function loadOlderMessages() {
    if (!initialSession?.token || !activeConversationId || messagesLoadingMore || !messageHasMoreRef.current[activeConversationId]) return;
    const cursor = messageCursorRef.current[activeConversationId];
    if (!cursor) return;
    setMessagesLoadingMore(true);
    try {
      const remote = await conversationsApi.messages(initialSession.token, activeConversationId, cursor);
      messageCursorRef.current[activeConversationId] = remote.nextCursor;
      messageHasMoreRef.current[activeConversationId] = remote.hasMore;
      const older = remote.items.map(apiMessageToMessage);
      setMessages((current) => ({
        ...current,
        [activeConversationId]: [...older, ...(current[activeConversationId] ?? [])].filter((message, index, all) => all.findIndex((item) => item.id === message.id) === index),
      }));
    } finally {
      setMessagesLoadingMore(false);
    }
  }

  const activeConversation =
    conversationList.find((item) => item.id === activeConversationId) ?? conversationList[0] ?? {
      id: "",
      contact: { id: "", name: "JyoChat", initials: "J", color: "violet", presence: "offline" as const },
      preview: "No conversations yet",
      time: "",
      unread: 0,
    };
  activeConversationIdRef.current = activeConversationId;

  useEffect(() => {
    if (!initialSession?.token) return;
    const socket = io(API_BASE_URL, { auth: { token: initialSession.token }, transports: ["websocket", "polling"] });
    socketRef.current = socket;

    socket.on("connect", () => {
      if (activeConversationIdRef.current) socket.emit("conversation:join", activeConversationIdRef.current);
    });

    const addIncomingMessage = (payload: ApiMessage) => {
      const message = apiMessageToMessage(payload);
      setMessages((current) => {
        const thread = current[payload.conversationKey] ?? [];
        if (thread.some((item) => item.id === message.id)) return current;
        return { ...current, [payload.conversationKey]: [...thread, message] };
      });
      setConversationList((current) => current.map((conversation) => conversation.id === payload.conversationKey
        ? { ...conversation, preview: messagePreview(message), time: message.time }
        : conversation));
    };

    socket.on("message:new", addIncomingMessage);
    socket.on("notification:new", () => {
      if (initialSession.token) void conversationsApi.list(initialSession.token).then((remote) => {
        const next = remote.items.map(apiConversationToConversation).filter((item): item is Conversation => Boolean(item));
        setConversationList(next);
      }).catch(() => undefined);
    });
    socket.on("presence:update", ({ userId, isOnline }: { userId: string; isOnline: boolean }) => {
      setContactList((current) => current.map((contact) => contact.registeredUserId === userId ? { ...contact, presence: isOnline ? "online" : "offline" } : contact));
      setConversationList((current) => current.map((conversation) => conversation.contact.registeredUserId === userId
        ? { ...conversation, contact: { ...conversation.contact, presence: isOnline ? "online" : "offline" } }
        : conversation));
    });
    socket.on("connect_error", () => notify("Real-time connection unavailable; retrying…"));

    return () => {
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
    };
  }, [initialSession?.token, initialSession?.user.id]);

  useEffect(() => {
    if (socketRef.current?.connected && activeConversationId) {
      socketRef.current.emit("conversation:join", activeConversationId);
    }
  }, [activeConversationId]);
  const chatTheme = chatThemes[activeConversation.id] ?? "dune";
  const isMuted = mutedConversationIds.has(activeConversationId);
  const isBlocked = blockedConversationIds.has(activeConversationId);
  const activeGroupMembers = activeConversation.group
    ? contactList.filter((contact) => activeConversation.memberIds?.includes(contact.id))
    : [];

  const filteredConversations = useMemo(
    () =>
      conversationList
        .filter((item) =>
          `${item.contact.name} ${item.preview}`.toLowerCase().includes(query.toLowerCase()),
        )
        .filter((item) =>
          chatFilter === "all" ||
          (chatFilter === "unread" && item.unread > 0) ||
          (chatFilter === "groups" && item.group) ||
          (chatFilter.startsWith("list-") &&
            customLists.find((list) => list.id === chatFilter)?.memberIds.includes(item.id)),
        )
        .map((item) => ({ ...item, muted: mutedConversationIds.has(item.id) })),
    [chatFilter, conversationList, customLists, mutedConversationIds, query],
  );
  const unreadCount = conversationList.reduce((total, conversation) => total + conversation.unread, 0);

  const filteredContacts = useMemo(
    () => {
      const term = query.trim().toLowerCase();
      return contactList.filter((contact) => contact.name.toLowerCase().includes(term) ||
        contact.email?.toLowerCase().includes(term));
    },
    [contactList, query],
  );
  const onlineContactCount = contactList.filter((contact) => contact.presence === "online").length;

  const searchMatchCount = useMemo(
    () =>
      chatSearch.trim()
        ? (messages[activeConversationId] ?? []).filter((message) =>
            message.text?.toLowerCase().includes(chatSearch.toLowerCase()),
          ).length
        : 0,
    [activeConversationId, chatSearch, messages],
  );

  useEffect(() => {
    return () => {
      if (recordingTimerRef.current) window.clearInterval(recordingTimerRef.current);
      mediaRecorderRef.current?.stream.getTracks().forEach((track) => track.stop());
    };
  }, []);

  function selectConversation(id: string) {
    // Keep the ref in sync immediately. This prevents an in-flight conversation
    // refresh from replacing a chat that was just opened from Contacts before
    // React has committed the state update.
    activeConversationIdRef.current = id;
    setActiveConversationId(id);
    setActiveTab("chats");
    setMobileChatOpen(true);
    cancelMessageEdit();
    setReplyTo(null);
    setDraft("");
  }

  function beginReply(message: Message) {
    if (isBlocked || isRecording) return;
    if (editingMessageId) cancelMessageEdit();
    setReplyTo({
      messageId: message.id,
      author: message.sender === "me" ? "You" : activeConversation.group ? "Group member" : activeConversation.contact.name,
      preview: messagePreview(message),
    });
    setShowEmojiPicker(false);
  }

  function forwardMessage(recipientIds: Set<string>) {
    if (!forwardSource) return;
    const outgoing = conversationList
      .filter(({ id }) => recipientIds.has(id) && !blockedConversationIds.has(id))
      .map((conversation) => ({
        conversation,
        message: makeOutgoingMessage({ text: forwardSource.text, attachment: forwardSource.attachment, forwarded: true }),
      }));
    if (!outgoing.length) return;
    appendOutgoingMessages(outgoing);
    setForwardSource(null);
    notify(outgoing.length === 1 ? `Message forwarded to ${outgoing[0].conversation.contact.name}` : `Message forwarded to ${outgoing.length} chats`);
  }

  function makeOutgoingMessage(content: Pick<Message, "text" | "attachment" | "replyTo" | "forwarded">): Message {
    return {
      ...content,
      id: crypto.randomUUID(),
      sender: "me",
      time: new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(new Date()),
      status: "sent",
    };
  }

  function appendOutgoingMessages(outgoing: { conversation: Conversation; message: Message }[]) {
    setMessages((current) => {
      const next = { ...current };
      for (const { conversation: { id }, message } of outgoing) {
        next[id] = [...(next[id] ?? []), message];
      }
      return next;
    });
    const byId = new Map(outgoing.map(({ conversation, message }) => [conversation.id, message]));
    setConversationList((current) => {
      const updated = current.map((conversation) => {
        const message = byId.get(conversation.id);
        return message ? { ...conversation, preview: messagePreview(message), time: message.time, typing: false } : conversation;
      });
      return [true, false].flatMap((pinned) => [
        ...updated.filter((item) => !!item.pinned === pinned && byId.has(item.id)),
        ...updated.filter((item) => !!item.pinned === pinned && !byId.has(item.id)),
      ]);
    });
    for (const { conversation: { id, contact }, message } of outgoing) {
      function scheduleReceipt(status: "delivered" | "read", delay: number) {
        window.setTimeout(() => {
          setMessages((current) => ({
            ...current,
            [id]: (current[id] ?? []).map((item) => item.id === message.id ? { ...item, status } : item),
          }));
        }, delay);
      }
      if (contact.presence !== "offline") scheduleReceipt("delivered", 550);
      if (contact.presence === "online") scheduleReceipt("read", 1650);
    }
  }

  async function sendMessage(inputText?: string) {
    if (isBlocked) {
      notify("Unblock this contact to send messages");
      return;
    }
    if (editingMessageId) {
      const text = editDraft.trim();
      const thread = messages[activeConversationId] ?? [];
      const original = thread.find((message) => message.id === editingMessageId);
      if (!text || !original || original.sender !== "me" || !original.text) return;
      if (text === original.text) {
        cancelMessageEdit();
        return;
      }
      setMessages((current) => ({
        ...current,
        [activeConversationId]: (current[activeConversationId] ?? []).map((message) =>
          message.id === editingMessageId ? { ...message, text, edited: true } : message,
        ),
      }));
      if (thread.at(-1)?.id === editingMessageId) {
        setConversationList((current) => current.map((conversation) =>
          conversation.id === activeConversationId ? { ...conversation, preview: text, time: original.time } : conversation,
        ));
      }
      cancelMessageEdit();
      notify("Message updated");
      return;
    }
    const text = (inputText ?? draft).trim();
    if (!text && !pendingAttachment) return;
    if (initialSession?.token && !activeConversationId) {
      notify("Open a registered contact before sending a message");
      return;
    }
    setDraft("");
    if (initialSession?.token && activeConversationId && text && !pendingAttachment) {
      if (sendingMessageRef.current) return;
      sendingMessageRef.current = true;
      try {
        let conversationId = activeConversationId;
        if (!conversationId.includes(":") && activeConversation.contact.registeredUserId) {
          const createdConversation = await conversationsApi.create(initialSession.token, activeConversation.contact.registeredUserId);
          conversationId = createdConversation._id;
          const nextConversation = apiConversationToConversation(createdConversation);
          if (nextConversation) setConversationList((current) => [nextConversation, ...current.filter((item) => item.id !== nextConversation.id)]);
          setActiveConversationId(conversationId);
        }
        const created = await conversationsApi.send(initialSession.token, conversationId, { text });
        const message = apiMessageToMessage(created);
        setMessages((current) => {
          const thread = current[conversationId] ?? [];
          return thread.some((item) => item.id === message.id) ? current : { ...current, [conversationId]: [...thread, message] };
        });
        setConversationList((current) => current.map((conversation) => conversation.id === conversationId
          ? { ...conversation, preview: text, time: message.time }
          : conversation));
        setReplyTo(null);
        setShowEmojiPicker(false);
      } catch (error) {
        notify(error instanceof Error ? error.message : "Message could not be sent");
      } finally {
        sendingMessageRef.current = false;
      }
      return;
    }
    const message = makeOutgoingMessage({
      text: text || undefined,
      attachment: pendingAttachment ?? undefined,
      replyTo: replyTo ?? undefined,
    });
    appendOutgoingMessages([{ conversation: activeConversation, message }]);
    setReplyTo(null);
    setPendingAttachment(null);
    setShowEmojiPicker(false);
  }

  function saveContact(displayName: string, emailAddress: string) {
    const name = displayName.trim().replace(/\s+/g, " ");
    const email = emailAddress.trim().toLowerCase();
    if (!name) return { field: "name", message: "Enter a contact name." } as const;
    if (email.length > 254 || !/^[a-z0-9!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z0-9!#$%&'*+/=?^_`{|}~-]+)*@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z0-9](?:[a-z0-9-]*[a-z0-9])?$/.test(email)) {
      return { field: "email", message: "Enter a valid email address." } as const;
    }
    if (contactList.some((person) => person.email?.toLowerCase() === email)) {
      return { field: "email", message: "A contact with this email address already exists." } as const;
    }
    const contact: Contact = {
      id: `contact-${crypto.randomUUID()}`,
      name,
      email,
      initials: name.split(" ").slice(0, 2).map((word) => [...word][0]).join("").toUpperCase(),
      color: "violet",
      presence: "offline",
      registered: false,
    };
    const saved = [contact, ...readSavedContacts().filter((item) => item.email?.toLowerCase() !== email)];
    persistSavedContacts(saved);
    setContactList((current) => [contact, ...current.filter((item) => item.email?.toLowerCase() !== email)]);
    setQuery("");
    notify(`${name} saved. Checking JyoChat...`);
    void syncSavedContacts(saved);
    return null;
  }

  function updateContact(contactId: string, displayName: string, emailAddress: string) {
    const name = displayName.trim().replace(/\s+/g, " ");
    const email = emailAddress.trim().toLowerCase();
    if (!name) return { field: "name", message: "Enter a contact name." } as const;
    if (email.length > 254 || !/^\S+@\S+\.\S+$/.test(email)) return { field: "email", message: "Enter a valid email address." } as const;
    if (contactList.some((person) => person.id !== contactId && person.email?.toLowerCase() === email)) {
      return { field: "email", message: "A contact with this email address already exists." } as const;
    }
    const current = contactList.find((person) => person.id === contactId);
    if (!current) return { field: "email", message: "Contact not found." } as const;
    const next = { ...current, name, email, initials: name.split(" ").slice(0, 2).map((word) => [...word][0]).join("").toUpperCase() };
    const saved = readSavedContacts().map((person) => person.id === contactId ? next : person);
    persistSavedContacts(saved);
    setContactList((currentList) => currentList.map((person) => person.id === contactId ? next : person));
    notify(`${name} updated.`);
    if (initialSession?.token && current.contactId) {
      void contactsApi.update(initialSession.token, current.contactId, { name, email })
        .then(() => syncSavedContacts(saved))
        .catch(() => notify("Contact updated locally; server sync failed."));
    } else {
      void syncSavedContacts(saved);
    }
    return null;
  }

  async function startChat(id: string) {
    const contact = contactList.find((person) => person.id === id);
    if (!contact) return;
    if (contact.isCurrentUser || contact.email?.trim().toLowerCase() === initialSession?.user.email.trim().toLowerCase()) {
      notify("This is your JyoChat account");
      return;
    }
    if (contact.registered === false) {
      notify(`${contact.name} is not available on JyoChat`);
      return;
    }
    let conversationId = conversationList.find((conversation) => conversation.contact.registeredUserId === contact.registeredUserId)?.id;
    if (!conversationId && initialSession?.user.id && contact.registeredUserId) {
      // Conversation IDs are deterministic on the server, so open the chat
      // immediately instead of waiting for a round trip to POST /conversations.
      conversationId = [initialSession.user.id, contact.registeredUserId].sort().join(":");
      const nextConversation: Conversation = {
        id: conversationId,
        contact,
        preview: "Start a conversation",
        time: "",
        unread: 0,
      };
      setConversationList((current) => [nextConversation, ...current.filter((item) => item.id !== conversationId)]);
    }
    if (!conversationId) return;
    setQuery("");
    setChatFilter("all");
    selectConversation(conversationId);
    setShowNewChat(false);
  }

  function notify(message: string) {
    setToast(message);
    window.setTimeout(() => setToast(null), 2200);
  }

  function toggleMute() {
    setMutedConversationIds((current) => {
      const next = new Set(current);
      if (next.has(activeConversationId)) next.delete(activeConversationId);
      else next.add(activeConversationId);
      return next;
    });
    notify(isMuted ? "Notifications turned on" : "Conversation muted");
  }

  function confirmBlock() {
    setBlockedConversationIds((current) => {
      const next = new Set(current);
      if (next.has(activeConversationId)) next.delete(activeConversationId);
      else next.add(activeConversationId);
      return next;
    });
    setShowBlockConfirm(false);
    setShowDetails(false);
    setReplyTo(null);
    cancelMessageEdit();
    notify(isBlocked ? "Contact unblocked" : "Contact blocked");
  }

  function openChatSearch() {
    setShowDetails(false);
    setChatSearchOpen(true);
    setMoreOpen(false);
  }

  function openEditProfile() {
    setProfileDraft(profile);
    setProfileImageError("");
    setProfileSaveError("");
    setShowEditProfile(true);
  }

  function closeEditProfile() {
    profileImageRequest.current += 1;
    setProfileImageLoading(false);
    setProfileImageError("");
    setProfileSaveError("");
    setProfileDraft(profile);
    setShowEditProfile(false);
  }

  function updateProfileDraft(field: "name" | "about", value: string) {
    setProfileDraft((current) => ({ ...current, [field]: value }));
  }

  async function selectProfileImage(file?: File) {
    if (!file) return;
    const request = ++profileImageRequest.current;
    setProfileImageError("");
    setProfileImageLoading(false);
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setProfileImageError("Choose a JPG, PNG, or WebP image.");
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setProfileImageError("Choose a photo that’s 5 MB or smaller.");
      return;
    }
    setProfileImageLoading(true);
    try {
      const avatarUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => typeof reader.result === "string" ? resolve(reader.result) : reject();
        reader.onerror = () => reject(reader.error);
        reader.readAsDataURL(file);
      });
      if (request !== profileImageRequest.current) return;
      const image = new Image();
      image.src = avatarUrl;
      await image.decode();
      if (request === profileImageRequest.current) setProfileDraft((current) => ({ ...current, avatarUrl }));
    } catch {
      if (request === profileImageRequest.current) setProfileImageError("Couldn’t read that photo. Try another image.");
    } finally {
      if (request === profileImageRequest.current) setProfileImageLoading(false);
    }
  }

  async function saveProfile() {
    if (profileImageLoading || profileSaving) return;
    if (!profileDraft.name.trim()) {
      notify("Please enter your name");
      return;
    }
    setProfileSaving(true);
    setProfileSaveError("");
    try {
      const savedUser = initialSession?.token
        ? await profileApi.update(initialSession.token, { name: profileDraft.name.trim(), avatar: profileDraft.avatarUrl })
        : null;
      const nextProfile = { ...profileDraft, name: savedUser?.name || profileDraft.name.trim(), avatarUrl: savedUser?.avatar || profileDraft.avatarUrl };
      setProfile(nextProfile);
      if (initialSession) {
        const savedSession = window.localStorage.getItem("jyochat.session");
        if (savedSession) {
          const nextSession = JSON.parse(savedSession) as AuthSession;
          nextSession.user = { ...nextSession.user, ...(savedUser || {}), name: nextProfile.name, avatar: nextProfile.avatarUrl };
          window.localStorage.setItem("jyochat.session", JSON.stringify(nextSession));
        }
      }
      setShowEditProfile(false);
      notify("Profile updated");
    } catch (cause) {
      const message = cause instanceof Error ? cause.message : "Unable to update profile";
      setProfileSaveError(message);
      notify(message);
    } finally {
      setProfileSaving(false);
    }
  }

  function openCreateGroup() {
    setShowNewChat(false);
    setShowCreateGroup(true);
    setGroupStep(1);
    setSelectedMemberIds(new Set());
    setGroupName("");
    setGroupAvatarUrl("");
  }

  function toggleGroupMember(id: string) {
    setSelectedMemberIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function selectGroupImage(file?: File) {
    if (file) setGroupAvatarUrl(URL.createObjectURL(file));
  }

  function createGroup() {
    if (!groupName.trim()) {
      notify("Add a group name");
      return;
    }
    const id = `group-${crypto.randomUUID()}`;
    const cleanName = groupName.trim();
    const group: Conversation = {
      id,
      contact: {
        id,
        name: cleanName,
        initials: cleanName.split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase(),
        color: "violet",
        presence: "online",
        avatarUrl: groupAvatarUrl,
      },
      preview: `${selectedMemberIds.size + 1} members · Group created`,
      time: "Now",
      unread: 0,
      group: true,
      memberIds: [...selectedMemberIds],
    };
    setConversationList((current) => [group, ...current]);
    setMessages((current) => ({ ...current, [id]: [] }));
    selectConversation(id);
    setShowCreateGroup(false);
    notify(`${cleanName} created`);
  }

  function insertEmoji(emoji: string) {
    (editingMessageId ? setEditDraft : setDraft)((current) => `${current}${emoji}`);
    setShowEmojiPicker(false);
  }

  function selectAttachment(file?: File) {
    if (!file) return;
    const kind = file.type.startsWith("image/")
      ? "image"
      : file.type.startsWith("audio/")
        ? "voice"
        : "file";
    const size = file.size < 1024 * 1024
      ? `${Math.max(1, Math.round(file.size / 1024))} KB`
      : `${(file.size / 1024 / 1024).toFixed(1)} MB`;
    setPendingAttachment({ kind, name: file.name, meta: size });
    setShowEmojiPicker(false);
  }

  async function startVoiceRecording() {
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      notify("Voice recording is not supported in this browser");
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      recordingChunksRef.current = [];
      cancelRecordingRef.current = false;
      recordingSecondsRef.current = 0;
      setRecordingSeconds(0);
      recorder.ondataavailable = (event) => {
        if (event.data.size) recordingChunksRef.current.push(event.data);
      };
      recorder.onstop = () => {
        stream.getTracks().forEach((track) => track.stop());
        if (recordingTimerRef.current) window.clearInterval(recordingTimerRef.current);
        recordingTimerRef.current = null;
        setIsRecording(false);
        if (!cancelRecordingRef.current && recordingChunksRef.current.length) {
          const seconds = Math.max(1, recordingSecondsRef.current);
          setPendingAttachment({
            kind: "voice",
            name: "Voice note",
            meta: `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`,
          });
          notify("Voice note ready to send");
        }
      };
      recorder.start();
      mediaRecorderRef.current = recorder;
      setShowEmojiPicker(false);
      setPendingAttachment(null);
      setIsRecording(true);
      recordingTimerRef.current = window.setInterval(() => {
        recordingSecondsRef.current += 1;
        setRecordingSeconds(recordingSecondsRef.current);
      }, 1000);
    } catch {
      notify("Microphone access is needed to record a voice note");
    }
  }

  function finishVoiceRecording() {
    if (mediaRecorderRef.current?.state === "recording") mediaRecorderRef.current.stop();
  }

  function cancelVoiceRecording() {
    cancelRecordingRef.current = true;
    if (mediaRecorderRef.current?.state === "recording") mediaRecorderRef.current.stop();
    else setIsRecording(false);
  }

  function openListBuilder() {
    setListName("");
    setListColor("indigo");
    setListMemberIds(new Set());
    setListBuilderStep(1);
    setShowListBuilder(true);
  }

  function toggleListMember(id: string) {
    setListMemberIds((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function createCustomList() {
    if (!listName.trim() || listMemberIds.size === 0) return;
    const id = `list-${crypto.randomUUID()}` as const;
    setCustomLists((current) => [
      ...current,
      { id, name: listName.trim(), color: listColor, memberIds: [...listMemberIds] },
    ]);
    setChatFilter(id);
    setShowListBuilder(false);
    notify(`${listName.trim()} list created`);
  }

  function editMessage(id: string) {
    const message = messages[activeConversationId]?.find((item) => item.id === id);
    if (isBlocked || isRecording || message?.sender !== "me" || !message.text) return;
    if (editingMessageId === id) return;
    setEditingMessageId(id);
    setEditDraft(message.text);
    setShowEmojiPicker(false);
  }

  function cancelMessageEdit() {
    setEditingMessageId(null);
    setEditDraft("");
    setShowEmojiPicker(false);
  }

  function reactToMessage(id: string, symbol: ReactionEmoji) {
    if (isBlocked) return;
    setMessages((current) => ({
      ...current,
      [activeConversationId]: (current[activeConversationId] ?? []).map((message) => {
        if (message.id !== id) return message;
        const reactions = message.reactions ?? [];
        const removeOnly = reactions.some((reaction) => reaction.symbol === symbol && reaction.reactedByMe);
        const next = reactions.map((reaction) => {
          const add = !removeOnly && reaction.symbol === symbol;
          return { ...reaction, count: reaction.count - Number(!!reaction.reactedByMe) + Number(add), reactedByMe: add };
        }).filter((reaction) => reaction.count > 0);
        if (!removeOnly && !next.some((reaction) => reaction.symbol === symbol)) {
          next.push({ symbol, count: 1, reactedByMe: true });
        }
        return { ...message, reactions: next };
      }),
    }));
  }

  function deleteMessage(id: string) {
    setMessages((current) => ({
      ...current,
      [activeConversationId]: (current[activeConversationId] ?? []).filter((message) => message.id !== id),
    }));
    if (editingMessageId === id) cancelMessageEdit();
    if (replyTo?.messageId === id) setReplyTo(null);
    notify("Message deleted");
  }

  const currentUser = {
    id: "me",
    name: profile.name,
    email: profile.email,
    initials: profile.name
      .split(" ")
      .map((part) => part[0])
      .join("")
      .slice(0, 2)
      .toUpperCase(),
    color: "sky",
    presence: "online" as const,
    avatarUrl: profile.avatarUrl,
  };

  return {
    activeConversation,
    activeGroupMembers,
    activeConversationId,
    activeTab,
    darkMode,
    chatTheme,
    chatFilter,
    chatSearch,
    chatSearchOpen,
    callMode,
    currentUser,
    draft: editingMessageId ? editDraft : draft,
    editingMessageId,
    replyTo,
    forwardSource,
    forwardRecipients: conversationList.filter(({ id }) => !blockedConversationIds.has(id)),
    filteredContacts,
    filteredConversations,
    customLists,
    listBuilderCandidates: conversationList,
    listBuilderStep,
    listColor,
    listMemberIds,
    listName,
    groupAvatarUrl,
    groupName,
    groupStep,
    messages: messages[activeConversationId] ?? [],
    isMuted,
    isBlocked,
    isRecording,
    moreOpen,
    onlineContactCount,
    contactCount: contactList.length,
    saveContact,
    updateContact,
    pendingAttachment,
    profile,
    profileDraft,
    profileImageError,
    profileImageLoading,
    profileSaving,
    profileSaveError,
    selectedMedia,
    selectedMemberIds,
    showBlockConfirm,
    showCreateGroup,
    mobileChatOpen,
    query,
    recordingSeconds,
    searchMatchCount,
    showDetails,
    showEditProfile,
    showListBuilder,
    showMedia,
    showNewChat,
    showEmojiPicker,
    toast,
    unreadCount,
    conversationLoading,
    conversationLoadingMore,
    conversationHasMore,
    messagesLoading,
    messagesLoadingMore,
    selectConversation,
    loadMoreConversations,
    loadOlderMessages,
    createGroup,
    cancelMessageEdit,
    beginReply,
    cancelReply: () => setReplyTo(null),
    setForwardSource,
    forwardMessage,
    reactToMessage,
    deleteMessage,
    editMessage,
    sendMessage,
    saveProfile,
    selectProfileImage,
    selectGroupImage,
    selectAttachment,
    startVoiceRecording,
    confirmBlock,
    notify,
    openChatSearch,
    openEditProfile,
    openCreateGroup,
    setActiveTab,
    setDarkMode,
    setChatTheme: (theme: ChatTheme) => setChatThemes((current) => ({ ...current, [activeConversation.id]: theme })),
    setChatFilter,
    setChatSearch,
    setChatSearchOpen,
    setCallMode,
    setDraft: editingMessageId ? setEditDraft : setDraft,
    setQuery,
    setShowDetails,
    closeEditProfile,
    setShowListBuilder,
    setListBuilderStep,
    setListColor,
    setListName,
    setShowMedia,
    setShowNewChat,
    setMobileChatOpen,
    setMoreOpen,
    setPendingAttachment,
    setSelectedMedia,
    setShowBlockConfirm,
    setShowCreateGroup,
    setShowEmojiPicker,
    setGroupName,
    setGroupStep,
    startChat,
    cancelVoiceRecording,
    finishVoiceRecording,
    toggleMute,
    toggleGroupMember,
    createCustomList,
    openListBuilder,
    toggleListMember,
    insertEmoji,
    updateProfileDraft,
  };
}

export type ChatController = ReturnType<typeof useChatController>;
