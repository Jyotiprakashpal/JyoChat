import { useEffect, useId, useRef, useState, type UIEvent } from "react";
import type { ChatController } from "../../controllers/useChatController";
import { Avatar, Brand, Button, EmptyState, Input, Toggle } from "../components/Primitives";
import { ChatListItem, ForwardMessageDialog, MessageBubble, TabBar, TypingIndicator } from "../components/ChatComponents";
import Icon from "../components/Icon";
import ComposerEmojiPicker from "../components/ComposerEmojiPicker";
import AddContactDialog from "../components/AddContactDialog";
import type { Contact } from "../../models/chat";
import type { AuthSession } from "../../services/api";
import { useVoiceCall } from "../../controllers/useVoiceCall";

function contactStatus(contact: Contact, onlineLabel = "Online") {
  if (contact.presence === "online") return onlineLabel;
  return contact.lastSeen ? `Last seen ${contact.lastSeen}` : "Offline";
}

export default function ChatAppView({ controller, session, onLogout }: { controller: ChatController; session: AuthSession; onLogout: () => void }) {
  const [conversationMenuOpen, setConversationMenuOpen] = useState(false);
  const [conversationMoreOpen, setConversationMoreOpen] = useState(false);
  const [showLogoutConfirm, setShowLogoutConfirm] = useState(false);
  const [disappearingMessages, setDisappearingMessages] = useState(false);
  const [showAddContact, setShowAddContact] = useState(false);
  const [editingContact, setEditingContact] = useState<Contact | null>(null);
  const videoStageRef = useRef<HTMLDivElement>(null);
  const videoDragRef = useRef<{ startX: number; startY: number; left: number; top: number } | null>(null);
  const [localVideoPosition, setLocalVideoPosition] = useState<{ left: number; top: number } | null>(null);
  const olderLoadInFlightRef = useRef(false);
  const composerInputRef = useRef<HTMLInputElement>(null);
  const emojiPickerId = useId();
  const messageAreaRef = useRef<HTMLDivElement>(null);
  const {
    activeConversation,
    activeGroupMembers,
    activeConversationId,
    activeTab,
    chatFilter,
    chatTheme,
    chatSearch,
    chatSearchOpen,
    conversationLoading,
    conversationLoadingMore,
    conversationHasMore,
    currentUser,
    darkMode,
    draft,
    editingMessageId,
    replyTo,
    forwardSource,
    forwardRecipients,
    filteredContacts,
    filteredConversations,
    customLists,
    listBuilderCandidates,
    listBuilderStep,
    listColor,
    listMemberIds,
    listName,
    groupAvatarUrl,
    groupName,
    groupStep,
    messages,
    messagesLoading,
    messagesLoadingMore,
    mobileChatOpen,
    isMuted,
    isBlocked,
    isRecording,
    moreOpen,
    onlineContactCount,
    pendingAttachment,
    profile,
    profileDraft,
    profileImageError,
    profileImageLoading,
    profileSaving,
    profileSaveError,
    selectedMedia,
    selectedMemberIds,
    query,
    recordingSeconds,
    searchMatchCount,
    showDetails,
    showEditProfile,
    showListBuilder,
    showBlockConfirm,
    showCreateGroup,
    showMedia,
    showNewChat,
    showEmojiPicker,
    toast,
    unreadCount,
    selectConversation,
    loadMoreConversations,
    loadOlderMessages,
    createGroup,
    cancelMessageEdit,
    beginReply,
    cancelReply,
    setForwardSource,
    forwardMessage,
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
    setChatTheme,
    setChatFilter,
    setChatSearch,
    setChatSearchOpen,
    setDraft,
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
  } = controller;

  const voiceCall = useVoiceCall(session.token, session.user.id);
  const callContact = filteredContacts.find((contact) => contact.registeredUserId === voiceCall.peerId || contact.id === voiceCall.peerId)
    || (activeConversation?.contact.registeredUserId === voiceCall.peerId || activeConversation?.contact.id === voiceCall.peerId ? activeConversation.contact : undefined)
    || (voiceCall.peerId ? { id: voiceCall.peerId, name: "JyoChat user", initials: "J", color: "violet" as const, presence: "online" as const } : undefined);

  useEffect(() => {
    if (voiceCall.phase === "idle") setLocalVideoPosition(null);
  }, [voiceCall.phase]);

  function startDraggingLocalVideo(event: any) {
    const stage = videoStageRef.current;
    const video = event.currentTarget as HTMLVideoElement;
    if (!stage) return;
    const stageRect = stage.getBoundingClientRect();
    const videoRect = video.getBoundingClientRect();
    videoDragRef.current = {
      startX: event.clientX,
      startY: event.clientY,
      left: videoRect.left - stageRect.left,
      top: videoRect.top - stageRect.top,
    };
    video.setPointerCapture?.(event.pointerId);
    event.preventDefault();
  }

  function dragLocalVideo(event: any) {
    const stage = videoStageRef.current;
    const video = event.currentTarget as HTMLVideoElement;
    const drag = videoDragRef.current;
    if (!stage || !drag) return;
    const stageRect = stage.getBoundingClientRect();
    const maxLeft = Math.max(8, stageRect.width - video.offsetWidth - 8);
    const maxTop = Math.max(8, stageRect.height - video.offsetHeight - 8);
    setLocalVideoPosition({
      left: Math.min(maxLeft, Math.max(8, drag.left + event.clientX - drag.startX)),
      top: Math.min(maxTop, Math.max(8, drag.top + event.clientY - drag.startY)),
    });
  }

  function stopDraggingLocalVideo(event: any) {
    videoDragRef.current = null;
    (event.currentTarget as HTMLVideoElement).releasePointerCapture?.(event.pointerId);
  }
  const activePeerId = activeConversation?.contact.registeredUserId
    || (activeConversation?.contact.registered ? activeConversation.contact.id : "")
    || "";

  const lastMessage = messages.at(-1);
  const previousThread = useRef({ id: activeConversationId, count: messages.length });
  useEffect(() => {
    const previous = previousThread.current;
    if (previous.id === activeConversationId && messages.length > previous.count && lastMessage?.sender === "me") {
      const area = messageAreaRef.current;
      if (area) area.scrollTop = area.scrollHeight;
    }
    previousThread.current = { id: activeConversationId, count: messages.length };
  }, [activeConversationId, lastMessage, messages.length]);

  function closeConversationMenu() {
    setConversationMenuOpen(false);
    setConversationMoreOpen(false);
  }

  function handleConversationListScroll(event: UIEvent<HTMLDivElement>) {
    const element = event.currentTarget;
    if (element.scrollHeight - element.scrollTop - element.clientHeight < 160) void loadMoreConversations();
  }

  async function handleMessageAreaScroll(event: UIEvent<HTMLDivElement>) {
    const element = event.currentTarget;
    if (element.scrollTop > 80 || olderLoadInFlightRef.current || messagesLoading || !messages.length) return;
    olderLoadInFlightRef.current = true;
    const previousHeight = element.scrollHeight;
    try {
      await loadOlderMessages();
      requestAnimationFrame(() => { element.scrollTop += element.scrollHeight - previousHeight; });
    } finally {
      olderLoadInFlightRef.current = false;
    }
  }

  const detailsOpen = activeTab === "chats" && showDetails;
  const nightWorkspace = activeTab === "chats" && chatTheme === "midnight";

  return (
    <main className={`app-shell ${darkMode ? "dark" : ""} ${nightWorkspace ? "is-night-workspace" : ""} ${detailsOpen ? "has-chat-details" : ""} ${mobileChatOpen && activeTab === "chats" ? "mobile-chat-open" : ""}`}>
      <aside className="sidebar">
        <Brand compact />
        <nav className="side-nav" aria-label="Primary navigation">
          <Button className={activeTab === "chats" ? "is-active" : ""} icon={<Icon name="chat" />} label="Chats" onClick={() => setActiveTab("chats")} />
          <Button className={activeTab === "contacts" ? "is-active" : ""} icon={<Icon name="contacts" />} label="Contacts" onClick={() => setActiveTab("contacts")} />
          <Button className={activeTab === "settings" ? "is-active" : ""} icon={<Icon name="settings" />} label="Settings" onClick={() => setActiveTab("settings")} />
        </nav>
        <div className="sidebar-bottom">
          <Button icon={<Icon name={darkMode ? "sun" : "moon"} />} label="Toggle theme" onClick={() => setDarkMode(!darkMode)} />
          <Avatar contact={currentUser} size="sm" />
        </div>
      </aside>

      <section className={`list-panel ${activeTab !== "chats" ? "desktop-hidden" : ""} ${activeTab === "chats" && !mobileChatOpen ? "" : "mobile-hidden"}`}>
        <header className="list-header">
          <div>
            <h1>JyoChat</h1>
          </div>
          <Button variant="secondary" icon={<Icon name="compose" />} label="New message" onClick={() => setShowNewChat(true)} />
        </header>
        <Input icon={<Icon name="search" />} aria-label="Search conversations" placeholder="Search messages" value={query} onChange={(event) => setQuery(event.target.value)} />
        <div className="filter-row">
          <Button className={chatFilter === "all" ? "is-selected" : ""} onClick={() => setChatFilter("all")}>All</Button>
          <Button className={chatFilter === "unread" ? "is-selected" : ""} onClick={() => setChatFilter("unread")}>Unread <span className="mini-count">{unreadCount}</span></Button>
          <Button className={chatFilter === "groups" ? "is-selected" : ""} onClick={() => setChatFilter("groups")}>Groups</Button>
          {customLists.map((list) => <Button key={list.id} className={chatFilter === list.id ? `is-selected custom-list-${list.color}` : ""} onClick={() => setChatFilter(list.id)}>{list.name}</Button>)}
          <Button className="add-favorite-button" icon={<Icon name="plus" />} label="Create a chat list" onClick={openListBuilder} />
        </div>
        <div className="conversation-list" onScroll={handleConversationListScroll}>
          {conversationLoading ? <div className="loading-state" role="status" aria-label="Loading conversations"><span className="loading-spinner" /><span>Loading conversations…</span></div> : filteredConversations.length ? filteredConversations.map((item) => (
            <ChatListItem key={item.id} item={item} active={activeConversationId === item.id} onClick={() => selectConversation(item.id)} />
          )) : <EmptyState title="No conversations found" body="Try a different name or message." />}
          {!conversationLoading && conversationLoadingMore && <div className="pagination-loading" role="status">Loading more conversations…</div>}
        </div>
      </section>

      <section className={`chat-panel chat-theme-${chatTheme} ${chatSearchOpen ? "is-searching" : ""} ${activeTab !== "chats" ? "desktop-hidden" : ""} ${activeTab === "chats" && mobileChatOpen ? "" : "mobile-hidden"}`}>
        <header className="chat-header">
          <Button className="mobile-back" icon={<Icon name="back" />} label="Back to chats" onClick={() => setMobileChatOpen(false)} />
          {activeConversation.group ? (
            <Button className="chat-person group-info-trigger" label={`Open ${activeConversation.contact.name} group info`} onClick={() => setShowDetails(true)}>
              <Avatar contact={activeConversation.contact} />
              <span>
                <strong>{activeConversation.contact.name}</strong>
                <small>{activeGroupMembers.length + 1} members · Tap for group info</small>
              </span>
            </Button>
          ) : (
            <div className="chat-person">
              <Avatar contact={activeConversation.contact} />
              <span>
                <strong>{activeConversation.contact.name}</strong>
                <small>{isBlocked ? "Blocked contact" : contactStatus(activeConversation.contact, "Online now")}</small>
              </span>
            </div>
          )}
          <div className="header-actions">
            <Button icon={<Icon name="phone" />} label="Start voice call" disabled={!activePeerId || activeConversation.contact.isCurrentUser} onClick={() => { void voiceCall.startCall(activePeerId); }} />
            <Button icon={<Icon name="video" />} label="Start video call" disabled={!activePeerId || activeConversation.contact.isCurrentUser} onClick={() => { void voiceCall.startCall(activePeerId, "video"); }} />
            <Button
              className={conversationMenuOpen ? "is-active" : ""}
              icon={<Icon name="more" />}
              label="Open conversation menu"
              aria-expanded={conversationMenuOpen}
              onClick={() => {
                setConversationMenuOpen(!conversationMenuOpen);
                setConversationMoreOpen(false);
              }}
            />
          </div>
          {conversationMenuOpen && (
            <>
              <button className="conversation-menu-backdrop" aria-label="Close conversation menu" onClick={closeConversationMenu} />
              <div className="conversation-menu" role="menu" aria-label="Conversation actions">
                <Button role="menuitem" onClick={() => { closeConversationMenu(); openCreateGroup(); }}>New group</Button>
                <Button role="menuitem" onClick={() => { closeConversationMenu(); setShowDetails(true); }}>
                  {activeConversation.group ? "Group info" : "View contact"}
                </Button>
                <Button role="menuitem" onClick={() => { closeConversationMenu(); openChatSearch(); }}>Search</Button>
                <Button role="menuitem" onClick={() => { closeConversationMenu(); setShowMedia(true); }}>Media, links and docs</Button>
                <Button role="menuitem" onClick={() => { toggleMute(); closeConversationMenu(); }}>
                  {isMuted ? "Unmute notifications" : "Mute notifications"}
                </Button>
                <Button
                  role="menuitem"
                  className={disappearingMessages ? "is-enabled" : ""}
                  onClick={() => {
                    const enabled = !disappearingMessages;
                    setDisappearingMessages(enabled);
                    notify(`Disappearing messages ${enabled ? "enabled" : "disabled"}`);
                    closeConversationMenu();
                  }}
                >
                  <span>Disappearing messages</span>
                  {disappearingMessages && <small>On</small>}
                </Button>
                <Button role="menuitem" onClick={() => { closeConversationMenu(); setShowDetails(true); }}>Chat theme</Button>
                <div className="conversation-menu-divider" />
                <Button className="conversation-more-trigger" role="menuitem" aria-expanded={conversationMoreOpen} onClick={() => setConversationMoreOpen(!conversationMoreOpen)}>
                  <span>More</span><Icon name="arrow" size="sm" />
                </Button>
                {conversationMoreOpen && (
                  <div className="conversation-more-menu" role="menu" aria-label="More conversation actions">
                    <Button role="menuitem" onClick={() => { notify("Chat export prepared"); closeConversationMenu(); }}>Export chat</Button>
                    <Button role="menuitem" onClick={() => { notify("Chat cleared for this demo"); closeConversationMenu(); }}>Clear chat</Button>
                    <Button className="danger-menu-item" role="menuitem" onClick={() => { closeConversationMenu(); setShowBlockConfirm(true); }}>
                      {isBlocked ? "Unblock contact" : "Block contact"}
                    </Button>
                  </div>
                )}
              </div>
            </>
          )}
        </header>
        {chatSearchOpen && (
          <div className="chat-search-strip">
            <span className="search-leading"><Icon name="search" /></span>
            <Input aria-label="Search this conversation" placeholder="Search messages…" value={chatSearch} onChange={(event) => setChatSearch(event.target.value)} autoFocus />
            <span className={`search-result-count ${chatSearch ? "" : "is-empty"}`}>
              {chatSearch ? <><strong>{searchMatchCount}</strong><small>{searchMatchCount === 1 ? "result" : "results"}</small></> : <small>Start typing</small>}
            </span>
            <Button className="search-close" icon={<Icon name="close" />} label="Close message search" onClick={() => { setChatSearchOpen(false); setChatSearch(""); }} />
          </div>
        )}

        <div className="message-area" ref={messageAreaRef} onScroll={handleMessageAreaScroll}>
          <div className="date-separator"><span>Today</span></div>
          {messagesLoading ? <div className="loading-state chat-loading-state" role="status" aria-label="Loading messages"><span className="loading-spinner" /><span>Loading chat…</span></div> : messages.length ? messages.map((message) => (
            <MessageBubble key={message.id} message={message} canCompose={!isBlocked && !isRecording}
              canReact={!isBlocked} onReact={(symbol) => controller.reactToMessage(message.id, symbol)}
              canJumpToQuote={!!message.replyTo && messages.some(({ id }) => id === message.replyTo?.messageId)}
              onReply={() => { beginReply(message); composerInputRef.current?.focus(); }}
              onForward={() => setForwardSource(message)}
              onEdit={() => { editMessage(message.id); composerInputRef.current?.focus(); }}
              onDelete={() => deleteMessage(message.id)}
            />
          )) : (
            <EmptyState title="A fresh conversation" body={`Say hello to ${activeConversation.contact.name}.`} />
          )}
          {!messagesLoading && messagesLoadingMore && <div className="pagination-loading chat-pagination-loading" role="status">Loading older messages…</div>}
          {activeConversation.id === "maya" && (
            <div className="typing-row">
              <Avatar contact={activeConversation.contact} size="sm" />
              <TypingIndicator />
            </div>
          )}
        </div>

        <footer className={`composer ${isBlocked ? "is-blocked" : ""} ${replyTo || editingMessageId ? "flex-wrap" : ""}`}>
          {isBlocked ? (
            <div className="blocked-composer">
              <Icon name="lock" />
              <span>You blocked this contact</span>
              <Button onClick={() => setShowBlockConfirm(true)}>Unblock</Button>
            </div>
          ) : (
          isRecording ? (
            <div className="voice-recording-bar">
              <Button className="recording-cancel" icon={<Icon name="close" />} label="Cancel recording" onClick={cancelVoiceRecording} />
              <span className="recording-live"><i />Recording</span>
              <span className="recording-wave">{Array.from({ length: 24 }, (_, index) => <i key={index} />)}</span>
              <time>{Math.floor(recordingSeconds / 60)}:{String(recordingSeconds % 60).padStart(2, "0")}</time>
              <Button className="recording-finish" icon={<Icon name="check" />} label="Finish recording" onClick={finishVoiceRecording} />
            </div>
          ) : (
          <>
          {replyTo && !editingMessageId && (
            <div className="mb-1 flex min-w-0 basis-full items-center gap-2.5 rounded-xl border border-[var(--line)] border-s-[3px] border-s-indigo-400 bg-[var(--surface-subtle)] py-1 ps-3 pe-1 text-sm text-[var(--ink)]">
              <span className="shrink-0"><Icon name="reply" /></span>
              <div className="grid min-w-0 flex-1" aria-live="polite">
                <strong className="truncate">Replying to {replyTo.author === "You" ? "yourself" : replyTo.author}</strong>
                <span className="truncate text-[var(--ink-soft)]">{replyTo.preview}</span>
              </div>
              <Button className="size-11 shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-400" icon={<Icon name="close" size="sm" />} label="Cancel reply" onClick={() => { cancelReply(); composerInputRef.current?.focus(); }} />
            </div>
          )}
          {editingMessageId && (
            <div className="mb-1 flex min-w-0 basis-full items-center gap-2.5 rounded-xl border border-[var(--line)] border-s-[3px] border-s-indigo-400 bg-[var(--surface-subtle)] py-1 ps-3 pe-1 text-sm text-[var(--ink)]">
              <span className="shrink-0"><Icon name="compose" /></span>
              <div className="grid min-w-0 flex-1" aria-live="polite">
                <strong>Editing message</strong>
                <span className="truncate text-[var(--ink-soft)]">{messages.find(({ id }) => id === editingMessageId)?.text}</span>
              </div>
              <Button className="size-11 shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-400" icon={<Icon name="close" size="sm" />} label="Cancel editing" onClick={() => { cancelMessageEdit(); composerInputRef.current?.focus(); }} />
            </div>
          )}
          {showEmojiPicker && (
            <ComposerEmojiPicker id={emojiPickerId} triggerId={`${emojiPickerId}-trigger`}
              dark={darkMode || chatTheme === "midnight"} onClose={() => setShowEmojiPicker(false)}
              onSelect={(emoji) => { insertEmoji(emoji); composerInputRef.current?.focus(); }}
            />
          )}
          {pendingAttachment && !editingMessageId && (
            <div className="pending-attachment">
              <span className="pending-file-icon"><Icon name={pendingAttachment.kind === "voice" ? "mic" : "clip"} /></span>
              <span><strong>{pendingAttachment.name ?? "Attachment"}</strong><small>{pendingAttachment.kind} · {pendingAttachment.meta}</small></span>
              <Button icon={<Icon name="close" size="sm" />} label="Remove attachment" onClick={() => setPendingAttachment(null)} />
            </div>
          )}
          <Button id={`${emojiPickerId}-trigger`} className={showEmojiPicker ? "is-active" : ""} icon={<Icon name="smile" />} label="Choose emoji"
            aria-haspopup="dialog" aria-expanded={showEmojiPicker} aria-controls={showEmojiPicker ? emojiPickerId : undefined}
            onClick={() => setShowEmojiPicker(!showEmojiPicker)}
          />
          {!editingMessageId && <label className="composer-file-button" title="Attach a file">
            <Icon name="clip" />
            <input type="file" aria-label="Attach a file" accept="image/*,audio/*,.pdf,.doc,.docx,.txt" onChange={(event) => { selectAttachment(event.target.files?.[0]); event.target.value = ""; }} />
          </label>}
          <Input
            ref={composerInputRef}
            aria-label={editingMessageId ? "Edit message text" : "Write a message"}
            placeholder={editingMessageId ? "Edit your message…" : "Write a message…"}
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.nativeEvent.isComposing) {
                event.preventDefault();
                event.stopPropagation();
                void sendMessage(event.currentTarget.value);
              }
              if (event.key === "Escape" && editingMessageId) cancelMessageEdit();
              else if (event.key === "Escape" && replyTo) cancelReply();
            }}
          />
          {!editingMessageId && <Button className={`voice-button ${draft || pendingAttachment ? "has-draft" : ""}`} icon={<Icon name="mic" />} label="Record voice note" onClick={startVoiceRecording} />}
          <Button variant="primary" className={`send-button ${editingMessageId || draft || pendingAttachment ? "has-draft" : ""} focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-500`}
            icon={<Icon name={editingMessageId ? "check" : "send"} />} label={editingMessageId ? "Save edit" : "Send message"}
            title={editingMessageId ? "Save edit" : "Send message"} disabled={!!editingMessageId && !draft.trim()}
            onClick={() => { void sendMessage(); if (editingMessageId) composerInputRef.current?.focus(); }}
          />
          </>
          )
          )}
        </footer>
      </section>

      {activeTab === "contacts" && (
        <section className="mobile-page contacts-page">
          <div className="contacts-content">
            <header className="contacts-hero">
              <div>
                <small>People you care about</small>
                <h1>Your circle, always close.</h1>
                <p>Start a conversation, bring friends together, or see who’s around right now.</p>
              </div>
              <div className="contacts-hero-side">
                <div className="contact-stat"><strong>{onlineContactCount}</strong><span><i />Online now</span></div>
                <div className="contact-stat"><strong>{controller.contactCount}</strong><span>Saved contacts</span></div>
                <Button variant="primary" icon={<Icon name="compose" />} onClick={() => setShowNewChat(true)}>New conversation</Button>
              </div>
            </header>

            <div className="contacts-toolbar">
              <Input icon={<Icon name="search" />} aria-label="Search contacts" placeholder="Search by name or email" value={query} onChange={(event) => setQuery(event.target.value)} />
              <Button variant="secondary" icon={<Icon name="contacts" />} onClick={openCreateGroup}>New group</Button>
            </div>

            <div className="contacts-section-heading">
              <span><small>Directory</small><strong>{query ? "Search results" : "All contacts"}</strong></span>
              <div className="flex flex-wrap items-center justify-end gap-x-3 gap-y-1">
                <small className="text-sm text-[var(--ink-soft)]">{filteredContacts.length} {filteredContacts.length === 1 ? "person" : "people"}</small>
                <Button variant="secondary" className="shrink-0 text-sm focus-visible:outline-2 focus-visible:outline-indigo-500" icon={<Icon name="plus" size="sm" />} onClick={() => setShowAddContact(true)}>Add contact</Button>
              </div>
            </div>

            {filteredContacts.length ? <div className="contacts-grid">
              {filteredContacts.map((contact) => (
                <div key={contact.id} className="premium-contact-card" role="button" tabIndex={0} onClick={() => startChat(contact.id)} onDoubleClick={() => setEditingContact(contact)} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") startChat(contact.id); }}>
                  {(() => {
                    const isCurrentUser = contact.isCurrentUser || Boolean(contact.email && currentUser.email && contact.email.trim().toLowerCase() === currentUser.email.trim().toLowerCase());
                    return <>
                  <Avatar contact={isCurrentUser && !contact.avatarUrl ? { ...contact, avatarUrl: currentUser.avatarUrl } : contact} size="lg" />
                  <span className="contact-card-copy">
                    <strong>{contact.name}{isCurrentUser ? " (You)" : ""}</strong>
                    <small className="wrap-anywhere">{contact.email || contactStatus(contact, "Available to chat")}</small>
                    <span className={`contact-presence ${isCurrentUser ? "contact-presence-current" : `contact-presence-${contact.registered !== false ? contact.presence : "offline"}`}`}><i />{isCurrentUser ? "You · Available on JyoChat" : contact.registered === false ? "Not available on JyoChat" : contactStatus(contact, "Available to chat")}</span>
                  </span>
                  <span className="contact-chat-action" role="button" tabIndex={0} onClick={(event) => { event.stopPropagation(); startChat(contact.id); }} onKeyDown={(event) => { if (event.key === "Enter" || event.key === " ") { event.stopPropagation(); startChat(contact.id); } }}><Icon name={contact.registered === false && !isCurrentUser ? "plus" : "chat"} /><small>{isCurrentUser ? "You" : contact.registered === false ? "Invite" : "Message"}</small></span>
                  <Button className="contact-edit-action" icon={<Icon name="compose" size="sm" />} label={`Edit ${contact.name}`} title={`Edit ${contact.name}`} aria-label={`Edit ${contact.name}`} onClick={(event) => { event.stopPropagation(); setEditingContact(contact); }} />
                    </>;
                  })()}
                </div>
              ))}
            </div> : <EmptyState title="No contacts found" body="Try a different name or email address." />}
          </div>
        </section>
      )}

      {activeTab === "settings" && (
        <section className="mobile-page settings-page premium-settings-page">
          <div className="premium-settings-content">
            <header className="settings-page-heading">
              <div><small>Personalize your space</small><h1>Settings</h1><p>Manage your Jyochat experience, privacy, and preferences.</p></div>
              <span className="settings-secure"><Icon name="lock" size="sm" /> Your data stays private</span>
            </header>

            <div className="settings-profile-hero">
              <span className="settings-profile-glow" />
              <Avatar contact={currentUser} size="xl" />
              <span className="settings-profile-copy">
                <small>Your profile</small>
                <strong>{profile.name}</strong>
                <span>{profile.email}</span>
                <p>{profile.about}</p>
              </span>
              <div className="settings-profile-actions">
                <span><i />Online</span>
                <Button icon={<Icon name="compose" />} onClick={openEditProfile}>Edit profile</Button>
              </div>
            </div>

            <div className="settings-columns">
              <section className="settings-section-card">
                <header><span><small>Preferences</small><strong>Make it yours</strong></span><span className="settings-section-icon"><Icon name="settings" /></span></header>
                <div className="premium-setting-row">
                  <span className="setting-icon"><Icon name={darkMode ? "moon" : "sun"} /></span>
                  <span><strong>Appearance</strong><small>{darkMode ? "Night theme is on" : "Light theme is on"}</small></span>
                  <Toggle checked={darkMode} onChange={() => setDarkMode(!darkMode)} label="Dark mode" />
                </div>
                <Button className="premium-setting-row" onClick={() => notify("Notification preferences opened")}>
                  <span className="setting-icon"><Icon name="bell" /></span><span><strong>Notifications</strong><small>Messages, groups and calls</small></span><Icon name="arrow" />
                </Button>
                <Button className="premium-setting-row" onClick={() => notify("Chat preferences opened")}>
                  <span className="setting-icon"><Icon name="chat" /></span><span><strong>Chats</strong><small>Wallpaper, history and backup</small></span><Icon name="arrow" />
                </Button>
              </section>

              <section className="settings-section-card">
                <header><span><small>Account</small><strong>Privacy & support</strong></span><span className="settings-section-icon"><Icon name="lock" /></span></header>
                <Button className="premium-setting-row" onClick={() => notify("Privacy controls opened")}>
                  <span className="setting-icon"><Icon name="lock" /></span><span><strong>Privacy</strong><small>Last seen, blocked contacts</small></span><Icon name="arrow" />
                </Button>
                <Button className="premium-setting-row" onClick={() => notify("Storage overview opened")}>
                  <span className="setting-icon"><Icon name="clip" /></span><span><strong>Storage and data</strong><small>Network usage and downloads</small></span><Icon name="arrow" />
                </Button>
                <Button className="premium-setting-row" onClick={() => notify("Help center opened")}>
                  <span className="setting-icon"><Icon name="info" /></span><span><strong>Help</strong><small>Support, terms and app info</small></span><Icon name="arrow" />
                </Button>
              </section>
            </div>

            <div className="settings-logout-panel">
              <span><Icon name="logout" /><span><strong>Ready to leave?</strong><small>You can sign back in anytime.</small></span></span>
              <Button variant="danger" icon={<Icon name="logout" />} onClick={() => setShowLogoutConfirm(true)}>Log out</Button>
            </div>
          </div>
        </section>
      )}

      <TabBar
        active={activeTab}
        onChange={(tab) => {
          setActiveTab(tab);
          if (tab === "chats") setMobileChatOpen(false);
        }}
      />

      {forwardSource && (
        <ForwardMessageDialog message={forwardSource} conversations={forwardRecipients}
          onDismiss={() => setForwardSource(null)} onForward={forwardMessage} />
      )}

      {showAddContact && <AddContactDialog onClose={() => setShowAddContact(false)} onSave={controller.saveContact} />}
      {editingContact && <AddContactDialog initialContact={editingContact} onClose={() => setEditingContact(null)} onSave={controller.saveContact} onUpdate={controller.updateContact} />}

      {showNewChat && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setShowNewChat(false)}>
          <section className="modal" role="dialog" aria-modal="true" aria-label="New chat" onMouseDown={(event) => event.stopPropagation()}>
            <header><div><small className="eyebrow">Start something</small><h2>New message</h2></div><Button icon={<Icon name="close" />} label="Close" onClick={() => setShowNewChat(false)} /></header>
            <Input icon={<Icon name="search" />} aria-label="Find people" placeholder="Search by name or email" value={query} onChange={(event) => setQuery(event.target.value)} autoFocus />
            <Button variant="secondary" className="new-group" onClick={openCreateGroup}><span className="group-icon"><Icon name="contacts" /></span><span><strong>Create a group</strong><small>Bring people together</small></span><Icon name="arrow" /></Button>
            <small className="section-label">{query.trim() ? "Search results" : "All contacts"}</small>
            <div className="contact-list compact">
              {filteredContacts.map((contact) => {
                const isCurrentUser = contact.isCurrentUser || Boolean(
                  contact.email && currentUser.email &&
                  contact.email.trim().toLowerCase() === currentUser.email.trim().toLowerCase(),
                );
                const displayContact = isCurrentUser
                  ? {
                      ...contact,
                      name: currentUser.name || contact.name,
                      avatarUrl: contact.avatarUrl || currentUser.avatarUrl,
                      initials: currentUser.initials || contact.initials,
                    }
                  : contact;

                return (
                  <Button key={contact.id} className="contact-row" onClick={() => startChat(contact.id)}>
                    <Avatar contact={displayContact} />
                    <span className="min-w-0 wrap-anywhere">
                      <strong>{displayContact.name}{isCurrentUser ? " (You)" : ""}</strong>
                      <small>{displayContact.email || contactStatus(displayContact)}</small>
                    </span>
                  </Button>
                );
              })}
              {!filteredContacts.length && <p className="text-sm text-[var(--ink-soft)]">No contacts match your search.</p>}
            </div>
          </section>
        </div>
      )}

      {showCreateGroup && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setShowCreateGroup(false)}>
          <section className="group-builder" role="dialog" aria-modal="true" aria-label="Create a group" onMouseDown={(event) => event.stopPropagation()}>
            <header>
              <Button icon={<Icon name="arrow" />} label={groupStep === 1 ? "Close group builder" : "Back to members"} onClick={() => groupStep === 1 ? setShowCreateGroup(false) : setGroupStep(1)} />
              <span><small>New group</small><strong>{groupStep === 1 ? "Add members" : "Group details"}</strong></span>
              <span className="group-step">{groupStep} / 2</span>
            </header>

            {groupStep === 1 ? (
              <>
                <div className="selected-summary">
                  <span><Icon name="contacts" /></span>
                  <div><strong>{selectedMemberIds.size} selected</strong><small>Choose at least two people</small></div>
                </div>
                <div className="group-member-list">
                  {filteredContacts.filter((contact) => contact.id !== "design").map((contact) => {
                    const selected = selectedMemberIds.has(contact.id);
                    return (
                      <Button key={contact.id} className={`group-member ${selected ? "is-selected" : ""}`} onClick={() => toggleGroupMember(contact.id)}>
                        <Avatar contact={contact} />
                        <span><strong>{contact.name}</strong><small>{contactStatus(contact)}</small></span>
                        <span className="member-check">{selected && <Icon name="check" size="sm" />}</span>
                      </Button>
                    );
                  })}
                </div>
                <Button variant="primary" className="group-next" disabled={selectedMemberIds.size < 2} onClick={() => setGroupStep(2)}>
                  Continue <span>→</span>
                </Button>
              </>
            ) : (
              <>
                <div className="group-photo-editor">
                  <span className="group-photo">
                    {groupAvatarUrl ? <img src={groupAvatarUrl} alt="" /> : <Icon name="contacts" size="lg" />}
                  </span>
                  <label className="upload-button">
                    <Icon name="compose" />
                    <span>Add group photo<small>Optional · JPG or PNG</small></span>
                    <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => selectGroupImage(event.target.files?.[0])} />
                  </label>
                </div>
                <label className="field-group group-name-field">
                  <span>Group name</span>
                  <Input icon={<Icon name="chat" />} aria-label="Group name" placeholder="Give your group a name" value={groupName} maxLength={40} onChange={(event) => setGroupName(event.target.value)} autoFocus />
                  <small>{groupName.length}/40</small>
                </label>
                <div className="group-recap">
                  <strong>{selectedMemberIds.size + 1} members</strong>
                  <div>{filteredContacts.filter((contact) => selectedMemberIds.has(contact.id)).slice(0, 5).map((contact) => <Avatar key={contact.id} contact={contact} size="sm" />)}</div>
                </div>
                <Button variant="primary" className="group-next" disabled={!groupName.trim()} onClick={createGroup}>
                  Create group <Icon name="check" />
                </Button>
              </>
            )}
          </section>
        </div>
      )}

      {showListBuilder && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setShowListBuilder(false)}>
          <section className="list-builder" role="dialog" aria-modal="true" aria-label="Create chat list" onMouseDown={(event) => event.stopPropagation()}>
            <header>
              <Button icon={<Icon name={listBuilderStep === 1 ? "close" : "arrow"} />} label={listBuilderStep === 1 ? "Close list builder" : "Back to list details"} onClick={() => listBuilderStep === 1 ? setShowListBuilder(false) : setListBuilderStep(1)} />
              <span><small>Custom filter</small><h2>{listBuilderStep === 1 ? "New list" : "Add people or groups"}</h2></span>
              <span className="list-step">{listBuilderStep} / 2</span>
            </header>

            {listBuilderStep === 1 ? (
              <>
                <label className="field-group list-name-field">
                  <span>List name</span>
                  <Input icon={<Icon name="star" />} aria-label="List name" placeholder="Example: Work, Friends" value={listName} maxLength={24} onChange={(event) => setListName(event.target.value)} autoFocus />
                  <small>{listName.length}/24</small>
                </label>
                <p className="list-builder-help">Your list becomes a filter at the top of the Chats tab.</p>
                <div className="list-color-section">
                  <span><strong>Tab color</strong><small>Choose an accent for quick recognition</small></span>
                  <div>
                    {["indigo", "emerald", "amber", "rose"].map((color) => (
                      <Button key={color} className={`list-color list-color-${color} ${listColor === color ? "is-selected" : ""}`} label={`${color} list color`} onClick={() => setListColor(color)}>
                        {listColor === color && <Icon name="check" size="sm" />}
                      </Button>
                    ))}
                  </div>
                </div>
                <div className="list-feature-note"><span><Icon name="contacts" /></span><span><strong>People and groups</strong><small>You’ll choose who belongs in this list next.</small></span></div>
                <Button variant="primary" className="list-builder-next" disabled={!listName.trim()} onClick={() => setListBuilderStep(2)}>
                  Add people or groups <span>→</span>
                </Button>
              </>
            ) : (
              <>
                <div className="list-selection-summary"><strong>{listMemberIds.size} selected</strong><small>Choose at least one conversation</small></div>
                <div className="list-member-picker">
                  {listBuilderCandidates.map((conversation) => {
                    const selected = listMemberIds.has(conversation.id);
                    return (
                      <Button key={conversation.id} className={`list-member-row ${selected ? "is-selected" : ""}`} onClick={() => toggleListMember(conversation.id)}>
                        <Avatar contact={conversation.contact} />
                        <span><strong>{conversation.contact.name}</strong><small>{conversation.group ? "Group conversation" : conversation.preview}</small></span>
                        <span className="list-member-check">{selected ? <Icon name="check" size="sm" /> : <Icon name="plus" size="sm" />}</span>
                      </Button>
                    );
                  })}
                </div>
                <Button variant="primary" className="list-builder-next" disabled={listMemberIds.size === 0} onClick={createCustomList}>
                  Create “{listName}” <Icon name="check" />
                </Button>
              </>
            )}
          </section>
        </div>
      )}

      {detailsOpen && (
        <aside className="details-drawer" aria-label={activeConversation.group ? "Group info" : "Contact info"}>
          <header><span className="details-header-mark"><Icon name={activeConversation.group ? "contacts" : "user"} size="sm" /></span><strong>{activeConversation.group ? "Group info" : "Contact info"}</strong><Button icon={<Icon name="close" />} label="Close details" onClick={() => setShowDetails(false)} /></header>
          <div className="details-profile-hero">
            <span className="profile-orbit" />
            <Avatar contact={activeConversation.contact} size="xl" />
            <h2>{activeConversation.contact.name}</h2>
            <p>{activeConversation.group ? `${activeGroupMembers.length + 1} members` : contactStatus(activeConversation.contact, "Online now")}</p>
            <small>{activeConversation.group ? "A shared space on Jyochat" : "Connected on Jyochat"}</small>
          </div>
          <div className="detail-actions">
            <Button className={isMuted ? "is-active" : ""} onClick={toggleMute}><Icon name="bell" /><span>{isMuted ? "Unmute" : "Mute"}</span></Button>
            <Button onClick={openChatSearch}><Icon name="search" /><span>Search</span></Button>
            <Button className={moreOpen ? "is-active" : ""} onClick={() => setMoreOpen(!moreOpen)}><Icon name="more" /><span>More</span></Button>
          </div>
          {moreOpen && (
            <div className="more-actions">
              <Button icon={<Icon name="contacts" />} onClick={() => notify("Contact card ready to share")}>Share contact</Button>
              <Button icon={<Icon name="clip" />} onClick={() => notify("Chat export prepared")}>Export chat</Button>
              <Button variant="danger" icon={<Icon name="logout" />} onClick={() => notify("Chat cleared for this demo")}>Clear chat</Button>
            </div>
          )}
          {activeConversation.group && (
            <div className="group-members-card">
              <header><span><strong>Members</strong><small>{activeGroupMembers.length + 1} people</small></span><Button icon={<Icon name="plus" />} label="Add group member" onClick={() => notify("Member picker opened")} /></header>
              <div className="group-members-list">
                <div className="group-member-info">
                  <Avatar contact={currentUser} />
                  <span><strong>{currentUser.name}</strong><small>You</small></span>
                  <b>Admin</b>
                </div>
                {activeGroupMembers.map((member, index) => (
                  <div className="group-member-info" key={member.id}>
                    <Avatar contact={member} />
                    <span><strong>{member.name}</strong><small>{contactStatus(member)}</small></span>
                    {index === 0 && <b>Admin</b>}
                  </div>
                ))}
              </div>
            </div>
          )}
          <div className="theme-card">
            <span className="theme-card-heading">
              <span><strong>Chat theme</strong><small>Choose a color for this conversation</small></span>
              <small>Live preview</small>
            </span>
            <div className="theme-options" role="group" aria-label="Chat theme">
              {([
                ["dune", "Dune", "Warm & calm"],
                ["ocean", "Ocean", "Cool & focused"],
                ["lilac", "Lilac", "Soft & playful"],
                ["midnight", "Night", "Easy on the eyes"],
              ] as const).map(([theme, label, description]) => (
                <Button
                  key={theme}
                  className={`theme-option theme-swatch-${theme} ${chatTheme === theme ? "is-active" : ""}`}
                  label={`${label} chat theme`}
                  aria-pressed={chatTheme === theme}
                  onClick={() => setChatTheme(theme)}
                >
                  <span className="theme-preview">
                    <span className="theme-preview-bar"><i /><i /><i /></span>
                    <span className="theme-preview-chat"><i /><i /><i /></span>
                  </span>
                  <span className="theme-option-copy"><strong>{label}</strong><small>{description}</small></span>
                  {chatTheme === theme && <span className="theme-check"><Icon name="check" size="sm" /></span>}
                </Button>
              ))}
            </div>
          </div>
          <div className="shared-card">
            <Button className="shared-card-trigger" onClick={() => setShowMedia(true)}>
              <span><strong>Shared media</strong><small>24 items</small></span><Icon name="arrow" />
            </Button>
            <div className="media-grid">
              {[0, 1, 2].map((item) => <Button key={item} label={`Open shared media ${item + 1}`} onClick={() => { setSelectedMedia(item); setShowMedia(true); }} />)}
            </div>
          </div>
          <div className="details-danger-zone">
            <span><Icon name="lock" /><span><strong>Privacy & safety</strong><small>Control how this contact can reach you</small></span></span>
            <Button variant="danger" className="danger-row" onClick={() => setShowBlockConfirm(true)}>
              {isBlocked ? "Unblock contact" : "Block contact"}
            </Button>
          </div>
        </aside>
      )}

      {showBlockConfirm && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setShowBlockConfirm(false)}>
          <section className="confirm-card" role="dialog" aria-modal="true" aria-label={`${isBlocked ? "Unblock" : "Block"} contact`} onMouseDown={(event) => event.stopPropagation()}>
            <span className={`confirm-icon ${isBlocked ? "is-unblock" : ""}`}><Icon name={isBlocked ? "user" : "lock"} size="lg" /></span>
            <h2>{isBlocked ? `Unblock ${activeConversation.contact.name}?` : `Block ${activeConversation.contact.name}?`}</h2>
            <p>{isBlocked ? "They will be able to message and call you again." : "They won’t be able to message or call you. You can unblock them anytime."}</p>
            <div className="confirm-actions">
              <Button variant="secondary" onClick={() => setShowBlockConfirm(false)}>Cancel</Button>
              <Button variant={isBlocked ? "primary" : "danger"} onClick={confirmBlock}>{isBlocked ? "Unblock" : "Block contact"}</Button>
            </div>
          </section>
        </div>
      )}

      {showLogoutConfirm && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setShowLogoutConfirm(false)}>
          <section className="confirm-card" role="dialog" aria-modal="true" aria-label="Confirm logout" onMouseDown={(event) => event.stopPropagation()}>
            <span className="confirm-icon"><Icon name="logout" size="lg" /></span>
            <h2>Log out of JyoChat?</h2>
            <p>You will be signed out from this device. You can sign in again anytime.</p>
            <div className="confirm-actions">
              <Button variant="secondary" onClick={() => setShowLogoutConfirm(false)}>Cancel</Button>
              <Button variant="danger" onClick={() => { setShowLogoutConfirm(false); onLogout(); }}>OK</Button>
            </div>
          </section>
        </div>
      )}

      {showMedia && (
        <div className="media-viewer" role="dialog" aria-modal="true" aria-label="Shared media">
          <header>
            <Button icon={<Icon name="arrow" />} label="Close shared media" onClick={() => { setShowMedia(false); setSelectedMedia(null); }} />
            <span><strong>Shared media</strong><small>24 photos, files and links</small></span>
            <Button icon={<Icon name="more" />} label="Media options" onClick={() => notify("Media options opened")} />
          </header>
          {selectedMedia !== null ? (
            <div className={`media-focus media-art-${selectedMedia % 6}`}>
              <Button icon={<Icon name="close" />} label="Close preview" onClick={() => setSelectedMedia(null)} />
              <div><span className="media-focus-shape" /><strong>Shared moment</strong><small>Today · 10:35</small></div>
            </div>
          ) : (
            <div className="media-gallery">
              {Array.from({ length: 12 }, (_, index) => (
                <Button key={index} className={`media-tile media-art-${index % 6}`} label={`View shared item ${index + 1}`} onClick={() => setSelectedMedia(index)}>
                  <span>{index % 4 === 3 ? "PDF" : ""}</span>
                </Button>
              ))}
            </div>
          )}
        </div>
      )}

      {showEditProfile && (
        <div className="modal-backdrop" role="presentation" onMouseDown={closeEditProfile}>
          <section className="edit-profile-modal" role="dialog" aria-modal="true" aria-label="Edit profile" onMouseDown={(event) => event.stopPropagation()} onKeyDown={(event) => { if (event.key === "Escape") closeEditProfile(); }}>
            <header>
              <div><small className="eyebrow">Your identity</small><h2>Edit profile</h2></div>
              <Button icon={<Icon name="close" />} label="Close profile editor" onClick={closeEditProfile} />
            </header>
            <div className="avatar-editor">
              <Avatar contact={{ ...currentUser, name: profileDraft.name || currentUser.name, avatarUrl: profileDraft.avatarUrl }} size="xl" />
              <div className="grid min-w-0 flex-1 justify-items-start gap-2">
                <label className="upload-button max-w-full py-2 focus-within:outline-2 focus-within:outline-offset-2 focus-within:outline-indigo-500">
                  <Icon name="compose" />
                  <span className="min-w-0 text-sm">{profileDraft.avatarUrl ? "Change photo" : "Upload photo"}</span>
                  <input type="file" aria-describedby={profileImageError ? "profile-photo-help profile-photo-error" : "profile-photo-help"} aria-invalid={!!profileImageError}
                    accept="image/jpeg,image/png,image/webp" onChange={(event) => {
                      const file = event.currentTarget.files?.[0];
                      event.currentTarget.value = "";
                      void selectProfileImage(file);
                    }} />
                </label>
                <p id="profile-photo-help" className="text-sm text-[var(--ink-soft)]">JPG, PNG, or WebP · 5 MB max</p>
                {profileImageLoading && <p role="status" className="text-sm text-[var(--ink-soft)]">Checking photo…</p>}
                {profileImageError && <p id="profile-photo-error" role="alert" className="text-sm font-medium text-red-700 dark:text-red-300">{profileImageError}</p>}
              </div>
            </div>
            <div className="profile-form">
              <label className="field-group">
                <span>Display name</span>
                <Input icon={<Icon name="user" />} aria-label="Display name" value={profileDraft.name} onChange={(event) => updateProfileDraft("name", event.target.value)} />
              </label>
              <label className="field-group">
                <span>About</span>
                <Input icon={<Icon name="chat" />} aria-label="About" value={profileDraft.about} onChange={(event) => updateProfileDraft("about", event.target.value)} />
              </label>
              <label className="field-group">
                <span>Email address</span>
                <Input icon={<span className="at-icon">@</span>} aria-label="Email address" value={profileDraft.email} disabled />
              </label>
            </div>
            {profileSaveError && <p className="profile-save-error" role="alert">{profileSaveError}</p>}
            <div className="profile-modal-actions">
              <Button variant="secondary" onClick={closeEditProfile}>Cancel</Button>
              <Button variant="primary" onClick={saveProfile} disabled={profileImageLoading || profileSaving}>{profileSaving ? "Saving..." : "Save changes"}</Button>
            </div>
          </section>
        </div>
      )}

      {voiceCall.phase !== "idle" && callContact && (
        <div className={`call-overlay ${voiceCall.callType === "video" ? "video-call-overlay" : ""}`} role="dialog" aria-modal="true" aria-label={`${voiceCall.callType} call`}>
          <div className="call-card">
            {voiceCall.callType === "video" ? (
              <div ref={videoStageRef} className="video-call-stage">
                <video ref={voiceCall.remoteVideoRef} className="remote-call-video" autoPlay playsInline aria-label="Remote video" />
                {!voiceCall.remoteVideoReady && <div className="video-call-placeholder"><Avatar contact={callContact} size="xl" /><strong>{callContact.name}</strong></div>}
                <video ref={voiceCall.localVideoRef} className="local-call-video" style={localVideoPosition ? { left: localVideoPosition.left, top: localVideoPosition.top, right: "auto", bottom: "auto" } : undefined} autoPlay muted playsInline aria-label="Your video" onPointerDown={startDraggingLocalVideo} onPointerMove={dragLocalVideo} onPointerUp={stopDraggingLocalVideo} onPointerCancel={stopDraggingLocalVideo} />
                {voiceCall.error && <div className="call-error-banner" role="alert">{voiceCall.error}</div>}
              </div>
            ) : (
              <span className="call-pulse"><Avatar contact={callContact} size="xl" /></span>
            )}
            <small>JyoChat {voiceCall.callType} call</small>
            <h2>{callContact.name}</h2>
            <p>{voiceCall.error || (voiceCall.phase === "incoming" ? "Incoming call" : voiceCall.phase === "connected" ? "Connected" : "Calling…")}</p>
            <div className="call-controls">
              {voiceCall.phase === "incoming" && <Button variant="primary" className="call-control" icon={<Icon name={voiceCall.callType === "video" ? "video" : "phone"} />} label="Accept call" onClick={() => { void voiceCall.acceptCall(); }} />}
              {voiceCall.phase !== "incoming" && <Button className={`call-control ${voiceCall.muted ? "is-muted" : ""}`} icon={<Icon name={voiceCall.muted ? "micOff" : "mic"} />} label={voiceCall.muted ? "Unmute microphone" : "Mute microphone"} title={voiceCall.muted ? "Unmute microphone" : "Mute microphone"} onClick={voiceCall.toggleMute} />}
              {voiceCall.callType === "video" && <Button className={`call-control ${voiceCall.screenSharing ? "is-muted" : ""}`} icon={<Icon name="screen" />} label={voiceCall.screenSharing ? "Stop sharing screen" : "Share screen"} title={voiceCall.phase !== "connected" ? "Available after the call connects" : !voiceCall.screenShareSupported ? "Screen sharing is not supported in this browser" : (voiceCall.screenSharing ? "Stop sharing screen" : "Share screen")} disabled={voiceCall.phase !== "connected"} onClick={() => { void voiceCall.toggleScreenShare(); }} />}
              {voiceCall.phase === "incoming" && <Button className="call-control" icon={<Icon name="close" />} label="Reject call" onClick={voiceCall.rejectCall} />}
              <Button variant="danger" className="end-call" icon={<Icon name="phone" />} label="End call" onClick={voiceCall.phase === "incoming" ? voiceCall.rejectCall : voiceCall.endCall} />
            </div>
          </div>
        </div>
      )}

      <p className="sr-only" role="status">{toast}</p>
    </main>
  );
}
