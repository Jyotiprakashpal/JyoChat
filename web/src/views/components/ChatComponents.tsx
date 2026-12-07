import type { Conversation, Message, TabId } from "../../models/chat";
import { Avatar, Button } from "./Primitives";
import Icon from "./Icon";

export function ChatListItem({ item, active, onClick }: { item: Conversation; active: boolean; onClick: () => void }) {
  return (
    <Button className={`chat-list-item ${active ? "is-active" : ""}`} onClick={onClick}>
      <Avatar contact={item.contact} />
      <span className="chat-item-content">
        <span className="chat-item-row">
          <strong>{item.contact.name}</strong>
          <small>{item.time}</small>
        </span>
        <span className="chat-item-row">
          <span className={item.typing ? "typing-text" : ""}>{item.preview}</span>
          <span className="chat-item-status">
            {item.muted && <span className="muted-indicator" aria-label="Muted conversation"><Icon name="mute" size="sm" /></span>}
            {item.unread > 0 && <b className="badge">{item.unread}</b>}
          </span>
        </span>
      </span>
    </Button>
  );
}

export function MessageBubble({ message }: { message: Message }) {
  return (
    <div className={`message-row message-${message.sender}`}>
      <div className="message-bubble">
        {message.replyTo && <div className="reply-preview">{message.replyTo}</div>}
        {message.attachment?.kind === "image" && (
          <div className="image-attachment">
            <span className="shape shape-one" />
            <span className="shape shape-two" />
            <span className="shape shape-three" />
            <span>{message.attachment.meta}</span>
          </div>
        )}
        {message.attachment?.kind === "file" && (
          <div className="file-attachment"><Icon name="clip" /><span><strong>{message.attachment.name}</strong><small>{message.attachment.meta}</small></span></div>
        )}
        {message.attachment?.kind === "voice" && (
          <div className="voice-attachment"><span className="voice-play">▶</span><span className="voice-wave">{Array.from({ length: 18 }, (_, index) => <i key={index} />)}</span><small>{message.attachment.meta}</small></div>
        )}
        {message.text && <p>{message.text}</p>}
        <span className="message-meta">
          {message.time}
          {message.sender === "me" && <Icon name="check" size="sm" />}
        </span>
        {message.reactions?.map((reaction) => (
          <span className="reaction" key={reaction.symbol}>{reaction.symbol} {reaction.count}</span>
        ))}
      </div>
    </div>
  );
}

export function TypingIndicator() {
  return (
    <div className="typing-indicator" aria-label="Typing">
      <span /><span /><span />
    </div>
  );
}

export function TabBar({ active, onChange }: { active: TabId; onChange: (tab: TabId) => void }) {
  const tabs: { id: TabId; label: string; icon: "chat" | "contacts" | "settings" }[] = [
    { id: "chats", label: "Chats", icon: "chat" },
    { id: "contacts", label: "Contacts", icon: "contacts" },
    { id: "settings", label: "Settings", icon: "settings" },
  ];
  return (
    <nav className="tab-bar" aria-label="Primary navigation">
      {tabs.map((tab) => (
        <Button key={tab.id} className={active === tab.id ? "is-active" : ""} onClick={() => onChange(tab.id)} icon={<Icon name={tab.icon} />}>
          <span>{tab.label}</span>
        </Button>
      ))}
    </nav>
  );
}
