import type { ChatController } from "../../controllers/useChatController";
import { Avatar, Brand, Button, EmptyState, Input, Toggle } from "../components/Primitives";
import { ChatListItem, MessageBubble, TabBar, TypingIndicator } from "../components/ChatComponents";
import Icon from "../components/Icon";

export default function ChatAppView({ controller, onLogout }: { controller: ChatController; onLogout: () => void }) {
  const {
    activeConversation,
    activeConversationId,
    activeTab,
    chatFilter,
    chatTheme,
    chatSearch,
    chatSearchOpen,
    callMode,
    currentUser,
    darkMode,
    draft,
    filteredContacts,
    filteredConversations,
    groupAvatarUrl,
    groupName,
    groupStep,
    messages,
    mobileChatOpen,
    isMuted,
    isBlocked,
    moreOpen,
    pendingAttachment,
    profile,
    profileDraft,
    selectedMedia,
    selectedMemberIds,
    query,
    searchMatchCount,
    showDetails,
    showEditProfile,
    showBlockConfirm,
    showCreateGroup,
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
  } = controller;

  return (
    <main className={`app-shell ${darkMode ? "dark" : ""} ${mobileChatOpen && activeTab === "chats" ? "mobile-chat-open" : ""}`}>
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

      <section className={`list-panel ${activeTab === "chats" && !mobileChatOpen ? "" : "mobile-hidden"}`}>
        <header className="list-header">
          <div>
            <small className="eyebrow">Your space</small>
            <h1>Messages</h1>
          </div>
          <Button variant="secondary" icon={<Icon name="compose" />} label="New message" onClick={() => setShowNewChat(true)} />
        </header>
        <Input icon={<Icon name="search" />} aria-label="Search conversations" placeholder="Search messages" value={query} onChange={(event) => setQuery(event.target.value)} />
        <div className="filter-row">
          <Button className={chatFilter === "all" ? "is-selected" : ""} onClick={() => setChatFilter("all")}>All</Button>
          <Button className={chatFilter === "unread" ? "is-selected" : ""} onClick={() => setChatFilter("unread")}>Unread <span className="mini-count">{unreadCount}</span></Button>
          <Button className={chatFilter === "groups" ? "is-selected" : ""} onClick={() => setChatFilter("groups")}>Groups</Button>
        </div>
        <div className="conversation-list">
          {filteredConversations.length ? filteredConversations.map((item) => (
            <ChatListItem key={item.id} item={item} active={activeConversationId === item.id} onClick={() => selectConversation(item.id)} />
          )) : <EmptyState title="No conversations found" body="Try a different name or message." />}
        </div>
      </section>

      <section className={`chat-panel chat-theme-${chatTheme} ${chatSearchOpen ? "is-searching" : ""} ${activeTab === "chats" && mobileChatOpen ? "" : "mobile-hidden"}`}>
        <header className="chat-header">
          <Button className="mobile-back" icon={<Icon name="arrow" />} label="Back to chats" onClick={() => setMobileChatOpen(false)} />
          <div className="chat-person">
            <Avatar contact={activeConversation.contact} />
            <span>
              <strong>{activeConversation.contact.name}</strong>
              <small>{isBlocked ? "Blocked contact" : activeConversation.contact.presence === "online" ? "Online now" : `Last seen ${activeConversation.contact.lastSeen}`}</small>
            </span>
          </div>
          <div className="header-actions">
            <Button icon={<Icon name="phone" />} label="Start voice call" onClick={() => setCallMode("voice")} />
            <Button icon={<Icon name="video" />} label="Start video call" onClick={() => setCallMode("video")} />
            <Button icon={<Icon name="more" />} label="Conversation details" onClick={() => setShowDetails(true)} />
          </div>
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

        <div className="message-area">
          <div className="date-separator"><span>Today</span></div>
          {messages.length ? messages.map((message) => <MessageBubble key={message.id} message={message} />) : (
            <EmptyState title="A fresh conversation" body={`Say hello to ${activeConversation.contact.name}.`} />
          )}
          {activeConversation.id === "maya" && (
            <div className="typing-row">
              <Avatar contact={activeConversation.contact} size="sm" />
              <TypingIndicator />
            </div>
          )}
        </div>

        <footer className={`composer ${isBlocked ? "is-blocked" : ""}`}>
          {isBlocked ? (
            <div className="blocked-composer">
              <Icon name="lock" />
              <span>You blocked this contact</span>
              <Button onClick={() => setShowBlockConfirm(true)}>Unblock</Button>
            </div>
          ) : (
          <>
          {showEmojiPicker && (
            <div className="emoji-picker" role="dialog" aria-label="Choose an emoji">
              <span><strong>Quick reactions</strong><Button icon={<Icon name="close" size="sm" />} label="Close emoji picker" onClick={() => setShowEmojiPicker(false)} /></span>
              <div>
                {["😀", "😂", "😍", "👍", "🎉", "❤️", "👏", "🔥", "😊", "🙏", "✨", "💯"].map((emoji) => (
                  <Button key={emoji} label={`Insert ${emoji}`} onClick={() => insertEmoji(emoji)}>{emoji}</Button>
                ))}
              </div>
            </div>
          )}
          {pendingAttachment && (
            <div className="pending-attachment">
              <span className="pending-file-icon"><Icon name={pendingAttachment.kind === "voice" ? "mic" : "clip"} /></span>
              <span><strong>{pendingAttachment.name ?? "Attachment"}</strong><small>{pendingAttachment.kind} · {pendingAttachment.meta}</small></span>
              <Button icon={<Icon name="close" size="sm" />} label="Remove attachment" onClick={() => setPendingAttachment(null)} />
            </div>
          )}
          <Button className={showEmojiPicker ? "is-active" : ""} icon={<Icon name="smile" />} label="Choose emoji" onClick={() => setShowEmojiPicker(!showEmojiPicker)} />
          <label className="composer-file-button" title="Attach a file">
            <Icon name="clip" />
            <input type="file" aria-label="Attach a file" accept="image/*,audio/*,.pdf,.doc,.docx,.txt" onChange={(event) => { selectAttachment(event.target.files?.[0]); event.target.value = ""; }} />
          </label>
          <Input
            aria-label="Write a message"
            placeholder="Write a message…"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === "Enter") sendMessage();
            }}
          />
          <Button className={`voice-button ${draft || pendingAttachment ? "has-draft" : ""}`} icon={<Icon name="mic" />} label="Record voice note" />
          <Button variant="primary" className={`send-button ${draft || pendingAttachment ? "has-draft" : ""}`} icon={<Icon name="send" />} label="Send message" onClick={sendMessage} />
          </>
          )}
        </footer>
      </section>

      {activeTab === "contacts" && (
        <section className="mobile-page">
          <header className="page-header"><div><small className="eyebrow">People</small><h1>Contacts</h1></div><Button variant="secondary" icon={<Icon name="compose" />} label="New contact" /></header>
          <Input icon={<Icon name="search" />} aria-label="Search contacts" placeholder="Search people" value={query} onChange={(event) => setQuery(event.target.value)} />
          <div className="contact-list">
            {filteredContacts.map((contact) => <Button key={contact.id} className="contact-row" onClick={() => startChat(contact.id)}><Avatar contact={contact} /><span><strong>{contact.name}</strong><small>{contact.presence === "online" ? "Online" : `Last seen ${contact.lastSeen}`}</small></span><Icon name="chat" /></Button>)}
          </div>
        </section>
      )}

      {activeTab === "settings" && (
        <section className="mobile-page settings-page">
          <header className="page-header"><div><small className="eyebrow">Personalize</small><h1>Settings</h1></div></header>
          <div className="profile-card"><Avatar contact={currentUser} size="xl" /><span><strong>{profile.name}</strong><small>{profile.email}</small></span><Button variant="secondary" onClick={openEditProfile}>Edit profile</Button></div>
          <div className="settings-card">
            <div className="setting-row"><span className="setting-icon"><Icon name={darkMode ? "moon" : "sun"} /></span><span><strong>Dark mode</strong><small>Reduce glare in low light</small></span><Toggle checked={darkMode} onChange={() => setDarkMode(!darkMode)} label="Dark mode" /></div>
            <div className="setting-row"><span className="setting-icon"><Icon name="bell" /></span><span><strong>Notifications</strong><small>Messages, groups and calls</small></span><Icon name="arrow" /></div>
            <div className="setting-row"><span className="setting-icon"><Icon name="lock" /></span><span><strong>Privacy & security</strong><small>Last seen, blocked contacts</small></span><Icon name="arrow" /></div>
          </div>
          <Button variant="danger" className="logout-button" icon={<Icon name="logout" />} onClick={onLogout}>Log out</Button>
        </section>
      )}

      <TabBar active={activeTab} onChange={setActiveTab} />

      {showNewChat && (
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setShowNewChat(false)}>
          <section className="modal" role="dialog" aria-modal="true" aria-label="New chat" onMouseDown={(event) => event.stopPropagation()}>
            <header><div><small className="eyebrow">Start something</small><h2>New message</h2></div><Button icon={<Icon name="close" />} label="Close" onClick={() => setShowNewChat(false)} /></header>
            <Input icon={<Icon name="search" />} aria-label="Find people" placeholder="Search by name or email" value={query} onChange={(event) => setQuery(event.target.value)} autoFocus />
            <Button variant="secondary" className="new-group" onClick={openCreateGroup}><span className="group-icon"><Icon name="contacts" /></span><span><strong>Create a group</strong><small>Bring people together</small></span><Icon name="arrow" /></Button>
            <small className="section-label">Suggested</small>
            <div className="contact-list compact">
              {filteredContacts.slice(0, 5).map((contact) => <Button key={contact.id} className="contact-row" onClick={() => startChat(contact.id)}><Avatar contact={contact} /><span><strong>{contact.name}</strong><small>{contact.presence === "online" ? "Online" : `Last seen ${contact.lastSeen}`}</small></span></Button>)}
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
                        <span><strong>{contact.name}</strong><small>{contact.presence === "online" ? "Online" : `Last seen ${contact.lastSeen}`}</small></span>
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

      {showDetails && (
        <aside className="details-drawer">
          <header><span className="details-header-mark"><Icon name={activeConversation.group ? "contacts" : "user"} size="sm" /></span><strong>{activeConversation.group ? "Group info" : "Contact info"}</strong><Button icon={<Icon name="close" />} label="Close details" onClick={() => setShowDetails(false)} /></header>
          <div className="details-profile-hero">
            <span className="profile-orbit" />
            <Avatar contact={activeConversation.contact} size="xl" />
            <h2>{activeConversation.contact.name}</h2>
            <p>{activeConversation.contact.presence === "online" ? "Online now" : `Last seen ${activeConversation.contact.lastSeen}`}</p>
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
        <div className="modal-backdrop" role="presentation" onMouseDown={() => setShowEditProfile(false)}>
          <section className="edit-profile-modal" role="dialog" aria-modal="true" aria-label="Edit profile" onMouseDown={(event) => event.stopPropagation()}>
            <header>
              <div><small className="eyebrow">Your identity</small><h2>Edit profile</h2></div>
              <Button icon={<Icon name="close" />} label="Close profile editor" onClick={() => setShowEditProfile(false)} />
            </header>
            <div className="avatar-editor">
              <Avatar contact={{ ...currentUser, name: profileDraft.name || currentUser.name, avatarUrl: profileDraft.avatarUrl }} size="xl" />
              <label className="upload-button">
                <Icon name="compose" />
                <span>Upload photo<small>JPG or PNG, up to 5 MB</small></span>
                <input type="file" accept="image/png,image/jpeg,image/webp" onChange={(event) => selectProfileImage(event.target.files?.[0])} />
              </label>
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
            <div className="profile-modal-actions">
              <Button variant="secondary" onClick={() => setShowEditProfile(false)}>Cancel</Button>
              <Button variant="primary" onClick={saveProfile}>Save changes</Button>
            </div>
          </section>
        </div>
      )}

      {callMode && (
        <div className="call-overlay" role="dialog" aria-modal="true" aria-label={`${callMode} call`}>
          <div className="call-card">
            <span className="call-pulse"><Avatar contact={activeConversation.contact} size="xl" /></span>
            <small>Jyochat {callMode} call</small>
            <h2>{activeConversation.contact.name}</h2>
            <p>Calling…</p>
            <div className="call-controls">
              <Button className="call-control" icon={<Icon name="mic" />} label="Mute microphone" />
              {callMode === "video" && <Button className="call-control" icon={<Icon name="video" />} label="Turn off camera" />}
              <Button variant="danger" className="end-call" icon={<Icon name="phone" />} label="End call" onClick={() => setCallMode(null)} />
            </div>
          </div>
        </div>
      )}

      {toast && <div className="toast"><span><Icon name="check" /></span>{toast}</div>}
    </main>
  );
}
