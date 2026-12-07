import { useMemo, useState } from "react";
import {
  contacts,
  conversations,
  initialMessages,
  type ChatFilter,
  type ChatTheme,
  type Conversation,
  type Message,
  type TabId,
} from "../models/chat";

// MVC Controller: owns presentation state and user actions; it renders no UI.
export function useChatController() {
  const [profile, setProfile] = useState({
    name: "Jordan Lee",
    email: "jordan@example.com",
    about: "Available and happy to chat.",
    avatarUrl: "",
  });
  const [profileDraft, setProfileDraft] = useState(profile);
  const [showEditProfile, setShowEditProfile] = useState(false);
  const [activeConversationId, setActiveConversationId] = useState("maya");
  const [conversationList, setConversationList] = useState<Conversation[]>(conversations);
  const [activeTab, setActiveTab] = useState<TabId>("chats");
  const [query, setQuery] = useState("");
  const [chatFilter, setChatFilter] = useState<ChatFilter>("all");
  const [draft, setDraft] = useState("");
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [pendingAttachment, setPendingAttachment] = useState<Message["attachment"] | null>(null);
  const [messages, setMessages] = useState(initialMessages);
  const [darkMode, setDarkMode] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const [showNewChat, setShowNewChat] = useState(false);
  const [showCreateGroup, setShowCreateGroup] = useState(false);
  const [groupStep, setGroupStep] = useState<1 | 2>(1);
  const [selectedMemberIds, setSelectedMemberIds] = useState<Set<string>>(() => new Set());
  const [groupName, setGroupName] = useState("");
  const [groupAvatarUrl, setGroupAvatarUrl] = useState("");
  const [toast, setToast] = useState<string | null>(null);
  const [mobileChatOpen, setMobileChatOpen] = useState(true);
  const [chatTheme, setChatTheme] = useState<ChatTheme>("dune");
  const [mutedConversationIds, setMutedConversationIds] = useState<Set<string>>(
    () => new Set(conversations.filter((conversation) => conversation.muted).map((conversation) => conversation.id)),
  );
  const [blockedConversationIds, setBlockedConversationIds] = useState<Set<string>>(() => new Set());
  const [chatSearchOpen, setChatSearchOpen] = useState(false);
  const [chatSearch, setChatSearch] = useState("");
  const [callMode, setCallMode] = useState<"voice" | "video" | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [showBlockConfirm, setShowBlockConfirm] = useState(false);
  const [showMedia, setShowMedia] = useState(false);
  const [selectedMedia, setSelectedMedia] = useState<number | null>(null);

  const activeConversation =
    conversationList.find((item) => item.id === activeConversationId) ?? conversationList[0];
  const isMuted = mutedConversationIds.has(activeConversationId);
  const isBlocked = blockedConversationIds.has(activeConversationId);

  const filteredConversations = useMemo(
    () =>
      conversationList
        .filter((item) =>
          `${item.contact.name} ${item.preview}`.toLowerCase().includes(query.toLowerCase()),
        )
        .filter((item) => chatFilter === "all" || (chatFilter === "unread" ? item.unread > 0 : item.group))
        .map((item) => ({ ...item, muted: mutedConversationIds.has(item.id) })),
    [chatFilter, conversationList, mutedConversationIds, query],
  );
  const unreadCount = conversationList.reduce((total, conversation) => total + conversation.unread, 0);

  const filteredContacts = useMemo(
    () => contacts.filter((contact) => contact.name.toLowerCase().includes(query.toLowerCase())),
    [query],
  );

  const searchMatchCount = useMemo(
    () =>
      chatSearch.trim()
        ? (messages[activeConversationId] ?? []).filter((message) =>
            message.text?.toLowerCase().includes(chatSearch.toLowerCase()),
          ).length
        : 0,
    [activeConversationId, chatSearch, messages],
  );

  function selectConversation(id: string) {
    setActiveConversationId(id);
    setActiveTab("chats");
    setMobileChatOpen(true);
  }

  function sendMessage() {
    if (isBlocked) {
      notify("Unblock this contact to send messages");
      return;
    }
    const text = draft.trim();
    if (!text && !pendingAttachment) return;
    const message: Message = {
      id: crypto.randomUUID(),
      sender: "me",
      text: text || undefined,
      attachment: pendingAttachment ?? undefined,
      time: new Intl.DateTimeFormat("en", { hour: "numeric", minute: "2-digit" }).format(new Date()),
      status: "sent",
    };
    setMessages((current) => ({
      ...current,
      [activeConversationId]: [...(current[activeConversationId] ?? []), message],
    }));
    setDraft("");
    setPendingAttachment(null);
    setShowEmojiPicker(false);
    setToast("Message sent");
    window.setTimeout(() => setToast(null), 2200);
  }

  function startChat(id: string) {
    selectConversation(id);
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
    notify(isBlocked ? "Contact unblocked" : "Contact blocked");
  }

  function openChatSearch() {
    setShowDetails(false);
    setChatSearchOpen(true);
    setMoreOpen(false);
  }

  function openEditProfile() {
    setProfileDraft(profile);
    setShowEditProfile(true);
  }

  function updateProfileDraft(field: "name" | "about", value: string) {
    setProfileDraft((current) => ({ ...current, [field]: value }));
  }

  function selectProfileImage(file?: File) {
    if (!file) return;
    const avatarUrl = URL.createObjectURL(file);
    setProfileDraft((current) => ({ ...current, avatarUrl }));
  }

  function saveProfile() {
    if (!profileDraft.name.trim()) {
      notify("Please enter your name");
      return;
    }
    setProfile(profileDraft);
    setShowEditProfile(false);
    notify("Profile updated");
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
    };
    setConversationList((current) => [group, ...current]);
    setMessages((current) => ({ ...current, [id]: [] }));
    setActiveConversationId(id);
    setActiveTab("chats");
    setMobileChatOpen(true);
    setShowCreateGroup(false);
    notify(`${cleanName} created`);
  }

  function insertEmoji(emoji: string) {
    setDraft((current) => `${current}${emoji}`);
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

  const currentUser = {
    id: "me",
    name: profile.name,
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
    activeConversationId,
    activeTab,
    darkMode,
    chatTheme,
    chatFilter,
    chatSearch,
    chatSearchOpen,
    callMode,
    currentUser,
    draft,
    filteredContacts,
    filteredConversations,
    groupAvatarUrl,
    groupName,
    groupStep,
    messages: messages[activeConversationId] ?? [],
    isMuted,
    isBlocked,
    moreOpen,
    pendingAttachment,
    profile,
    profileDraft,
    selectedMedia,
    selectedMemberIds,
    showBlockConfirm,
    showCreateGroup,
    mobileChatOpen,
    query,
    searchMatchCount,
    showDetails,
    showEditProfile,
    showMedia,
    showNewChat,
    showEmojiPicker,
    toast,
    unreadCount,
    selectConversation,
    createGroup,
    sendMessage,
    saveProfile,
    selectProfileImage,
    selectGroupImage,
    selectAttachment,
    confirmBlock,
    notify,
    openChatSearch,
    openEditProfile,
    openCreateGroup,
    setActiveTab,
    setDarkMode,
    setChatTheme,
    setChatFilter,
    setChatSearch,
    setChatSearchOpen,
    setCallMode,
    setDraft,
    setQuery,
    setShowDetails,
    setShowEditProfile,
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
    toggleMute,
    toggleGroupMember,
    insertEmoji,
    updateProfileDraft,
  };
}

export type ChatController = ReturnType<typeof useChatController>;
