import { useEffect, useId, useRef, useState } from "react";
import { messagePreview, reactionOptions, type Conversation, type Message, type ReactionEmoji, type TabId } from "../../models/chat";
import { Avatar, Button, Input } from "./Primitives";
import Icon from "./Icon";

export function ChatListItem({ item, active, onClick }: { item: Conversation; active: boolean; onClick: () => void }) {
  return (
    <Button className={`chat-list-item ${active ? "is-active" : ""} ${item.unread > 0 ? "has-unread" : ""}`} onClick={onClick}>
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

export function MessageBubble({ message, canCompose, canReact, canJumpToQuote, onReact, onReply, onForward, onEdit, onDelete }: {
  message: Message;
  canCompose: boolean;
  canReact: boolean;
  canJumpToQuote: boolean;
  onReact: (symbol: ReactionEmoji) => void;
  onReply: () => void;
  onForward: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const [actionsOpen, setActionsOpen] = useState(false);
  const actionsId = useId();
  const bubbleRef = useRef<HTMLDivElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const pressRef = useRef<{ timer: number; x: number; y: number } | null>(null);
  const quote = message.replyTo;
  const QuoteElement = canJumpToQuote ? "button" : "div";
  const showEdit = message.sender === "me" && !!message.text;
  const reactions = message.reactions ?? [];
  const myReaction = reactions.find(({ reactedByMe }) => reactedByMe)?.symbol;
  const reactionCount = reactions.reduce((sum, { count }) => sum + count, 0);
  const reactionSummary = reactions.map(({ symbol, count }) => `${reactionOptions.find((option) => option.symbol === symbol)?.label ?? symbol}: ${count}`).join(", ");

  function cancelPress() {
    if (pressRef.current) window.clearTimeout(pressRef.current.timer);
    pressRef.current = null;
  }

  function closeActions(restoreFocus = false) {
    menuRef.current?.hidePopover();
    if (restoreFocus) bubbleRef.current?.querySelector<HTMLButtonElement>(".message-actions-trigger")?.focus({ preventScroll: true });
  }

  function selectAction(action: () => void) {
    closeActions(true);
    action();
  }

  useEffect(() => cancelPress, []);

  useEffect(() => {
    if (!actionsOpen) return;
    function dismissOnScroll(event: Event) {
      if (event.target instanceof Node && menuRef.current?.contains(event.target)) return;
      menuRef.current?.hidePopover();
    }
    function dismissOnResize() { menuRef.current?.hidePopover(); }
    window.addEventListener("scroll", dismissOnScroll, true);
    window.addEventListener("resize", dismissOnResize);
    window.visualViewport?.addEventListener("resize", dismissOnResize);
    return () => {
      window.removeEventListener("scroll", dismissOnScroll, true);
      window.removeEventListener("resize", dismissOnResize);
      window.visualViewport?.removeEventListener("resize", dismissOnResize);
    };
  }, [actionsOpen]);

  function positionActions(menu: HTMLDivElement) {
    const trigger = bubbleRef.current?.querySelector<HTMLButtonElement>(".message-actions-trigger")?.getBoundingClientRect();
    if (!trigger) return;
    const viewport = window.visualViewport;
    const inset = 8;
    const visibleTop = (viewport?.offsetTop ?? 0) + inset;
    const visibleBottom = (viewport?.offsetTop ?? 0) + (viewport?.height ?? document.documentElement.clientHeight) - inset;
    const visibleLeft = (viewport?.offsetLeft ?? 0) + inset;
    const visibleRight = (viewport?.offsetLeft ?? 0) + (viewport?.width ?? document.documentElement.clientWidth) - inset;
    menu.style.maxWidth = `${visibleRight - visibleLeft}px`;
    menu.style.maxHeight = `${visibleBottom - visibleTop}px`;
    const { width, height } = menu.getBoundingClientRect();
    const below = trigger.bottom + 4;
    const above = trigger.top - 4;
    const roomBelow = visibleBottom - below;
    const roomAbove = above - visibleTop;
    const placeBelow = roomBelow >= height || roomBelow >= roomAbove;
    const menuHeight = Math.min(height, Math.max(44, placeBelow ? roomBelow : roomAbove));
    const left = trigger.right - width;
    const top = placeBelow ? below : above - menuHeight;
    menu.style.maxHeight = `${menuHeight}px`;
    menu.style.left = `${Math.max(visibleLeft, Math.min(left, visibleRight - width))}px`;
    menu.style.top = `${Math.max(visibleTop, Math.min(top, visibleBottom - menuHeight))}px`;
    menu.dataset.positioned = "true";
    menu.querySelector<HTMLButtonElement>("button:not(:disabled)")?.focus({ preventScroll: true });
  }

  return (
    <div id={`message-${message.id}`} tabIndex={-1} className={`message-row message-${message.sender} rounded-lg focus:not-focus-visible:outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--brand)] ${reactionCount ? "pb-8" : ""}`}>
      <div className="message-bubble" ref={bubbleRef}
        onContextMenu={(event) => {
          event.preventDefault();
          cancelPress();
          menuRef.current?.showPopover();
        }}
        onPointerDown={(event) => {
          if (event.pointerType !== "touch" || !event.isPrimary || (event.target as Element).closest("button, .message-actions-menu")) return;
          cancelPress();
          pressRef.current = { x: event.clientX, y: event.clientY, timer: window.setTimeout(() => menuRef.current?.showPopover(), 500) };
        }}
        onPointerMove={(event) => {
          const press = pressRef.current;
          if (press && Math.hypot(event.clientX - press.x, event.clientY - press.y) > 10) cancelPress();
        }}
        onPointerUp={cancelPress} onPointerCancel={cancelPress}
      >
        <Button className="message-actions-trigger" icon={<Icon name="more" size="sm" />} label="Message actions" aria-expanded={actionsOpen} aria-controls={actionsId} popoverTarget={actionsId} />
        <div ref={menuRef} className="message-actions-menu" data-quick-reactions={canReact ? "" : undefined} id={actionsId} popover="auto" role="group" aria-label="Message actions"
          onToggle={(event) => {
            const open = event.newState === "open";
            setActionsOpen(open);
            if (open) positionActions(event.currentTarget);
            else delete event.currentTarget.dataset.positioned;
          }}
          onKeyDown={(event) => {
            if (event.key === "Escape") {
              event.preventDefault();
              closeActions(true);
            }
          }}
          onBlur={(event) => {
            if (event.relatedTarget && !event.currentTarget.contains(event.relatedTarget) &&
              !event.relatedTarget.matches("[popoverTarget]")) closeActions();
          }}
        >
          {canReact && (
            <div role="group" aria-label="Quick reactions" className="mb-1 grid grid-cols-[repeat(auto-fit,minmax(44px,1fr))] border-b border-[var(--line)] pb-1">
              {reactionOptions.map(({ symbol, label }) => (
                <button key={symbol} type="button" aria-label={label} aria-pressed={myReaction === symbol}
                  onClick={() => selectAction(() => onReact(symbol))}
                  className="grid min-h-11 min-w-11 cursor-pointer place-items-center rounded-lg text-xl hover:bg-[var(--surface-subtle)] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-indigo-500 aria-pressed:bg-[var(--brand-soft)] aria-pressed:ring-1 aria-pressed:ring-inset aria-pressed:ring-indigo-400">
                  <span aria-hidden="true">{symbol}</span>
                </button>
              ))}
            </div>
          )}
          <Button icon={<Icon name="reply" size="sm" />} disabled={!canCompose} onClick={() => selectAction(onReply)}>Reply</Button>
          <Button icon={<Icon name="forward" size="sm" />} onClick={() => selectAction(onForward)}>Forward</Button>
          {showEdit && <Button icon={<Icon name="compose" size="sm" />} disabled={!canCompose} onClick={() => selectAction(onEdit)}>Edit message</Button>}
          <Button variant="danger" icon={<Icon name="logout" size="sm" />} onClick={() => selectAction(onDelete)}>Delete</Button>
        </div>
        {message.forwarded && <div className="mb-1 flex items-center gap-1.5 pr-10 text-sm font-medium"><Icon name="forward" size="sm" />Forwarded</div>}
        {quote && (
          <QuoteElement
            className={`mb-2 grid min-h-11 min-w-0 w-[calc(100%_-_36px)] rounded-md border-s-[3px] border-indigo-400 bg-[var(--surface-subtle)] px-2.5 py-1.5 text-start text-sm text-[var(--ink)] ${canJumpToQuote ? "cursor-pointer hover:bg-[var(--brand-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400" : ""}`}
            onClick={canJumpToQuote ? () => {
              const original = document.getElementById(`message-${quote.messageId}`);
              original?.scrollIntoView({ block: "center" });
              original?.focus({ preventScroll: true });
            } : undefined}
            aria-label={canJumpToQuote ? `Jump to original message from ${quote.author}: ${quote.preview}` : undefined}
          >
            <strong className="truncate">{quote.author}</strong>
            <span className="truncate text-[var(--ink-soft)]">{quote.preview}</span>
          </QuoteElement>
        )}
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
          {message.edited && <span className="me-1">Edited</span>}
          {message.time}
          {message.sender === "me" && (
            <span className={`receipt receipt-${message.status ?? "sent"}`} aria-label={message.status ?? "sent"}>
              <Icon name={message.status === "sent" ? "check" : "doubleCheck"} size="sm" />
            </span>
          )}
        </span>
        <span role="status" className="sr-only">{reactionCount ? `Reactions: ${reactionSummary}${myReaction ? ". Includes your reaction." : ""}` : "No reactions"}</span>
        {reactionCount > 0 && (
          <button type="button" popoverTarget={actionsId} aria-controls={actionsId} aria-expanded={actionsOpen} disabled={!canReact}
            aria-label={`Change reaction. ${reactionSummary}`} className="absolute top-[calc(100%_-_8px)] end-1 z-1 grid min-h-11 min-w-11 cursor-pointer items-start justify-items-end rounded-full focus-visible:outline-2 focus-visible:outline-indigo-500 disabled:cursor-default">
            <span aria-hidden="true" className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-sm text-[var(--ink)] shadow-sm ${myReaction ? "border-indigo-400 bg-[var(--brand-soft)]" : "border-[var(--line)] bg-[var(--surface)]"}`}>
              {reactions.map(({ symbol }) => <span key={symbol}>{symbol}</span>)}
              {reactionCount > 1 && <span>{reactionCount}</span>}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}

export function ForwardMessageDialog({ message, conversations, onDismiss, onForward }: {
  message: Message;
  conversations: Conversation[];
  onDismiss: () => void;
  onForward: (ids: Set<string>) => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const titleId = useId();
  const [query, setQuery] = useState("");
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const matches = conversations.filter(({ contact }) => contact.name.toLowerCase().includes(query.trim().toLowerCase()));

  useEffect(() => {
    const dialog = dialogRef.current;
    const opener = document.activeElement;
    dialog?.showModal();
    searchRef.current?.focus();
    return () => {
      dialog?.close();
      if (opener instanceof HTMLElement) opener.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog ref={dialogRef} aria-labelledby={titleId}
      className="fixed inset-0 m-auto max-h-[calc(100dvh-2rem)] w-[min(440px,calc(100vw-2rem))] overflow-y-auto rounded-3xl border border-[var(--line)] bg-[var(--surface)] p-4 text-[var(--ink)] shadow-[var(--shadow)] backdrop:bg-slate-950/55 sm:p-6"
      onCancel={(event) => { event.preventDefault(); onDismiss(); }}
      onClick={(event) => {
        if (event.target !== event.currentTarget) return;
        const { left, top, right, bottom } = event.currentTarget.getBoundingClientRect();
        if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) onDismiss();
      }}
    >
      <div className="grid gap-3">
        <header className="flex items-center justify-between gap-3">
          <h2 id={titleId} className="flex items-center gap-2 text-lg font-semibold"><Icon name="forward" />Forward message</h2>
          <Button className="size-11 shrink-0 focus-visible:outline-2 focus-visible:outline-indigo-400" icon={<Icon name="close" />} label="Close forward dialog" onClick={onDismiss} />
        </header>
        <div className="grid min-w-0 gap-0.5 rounded-xl border-s-[3px] border-indigo-400 bg-[var(--surface-subtle)] px-3 py-2 text-sm">
          <strong>Message preview</strong>
          <span className="truncate text-[var(--ink-soft)]">{messagePreview(message)}</span>
        </div>
        <Input ref={searchRef} icon={<Icon name="search" />} className="min-h-11 text-sm focus-within:outline-2 focus-within:outline-indigo-400" aria-label="Search chats to forward to" placeholder="Search chats or groups" value={query} onChange={(event) => setQuery(event.target.value)} />
        <fieldset className="min-w-0">
          <legend className="mb-1 text-sm font-semibold">Send to</legend>
          <div className="max-h-[min(264px,36dvh)] overflow-y-auto">
            {matches.map(({ id, contact, group }) => (
              <label key={id} className="flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-2 py-1 text-sm hover:bg-[var(--surface-subtle)] focus-within:outline-2 focus-within:-outline-offset-2 focus-within:outline-indigo-400">
                <Avatar contact={contact} size="sm" />
                <span className="min-w-0 flex-1">
                  <strong className="block truncate font-semibold">{contact.name}</strong>
                  <span className="block text-[var(--ink-soft)]">{group ? "Group" : "Direct chat"}</span>
                </span>
                <input type="checkbox" className="size-4 shrink-0 accent-indigo-600" checked={selectedIds.has(id)} onChange={(event) => {
                  const checked = event.target.checked;
                  setSelectedIds((current) => {
                    const next = new Set(current);
                    if (checked) next.add(id);
                    else next.delete(id);
                    return next;
                  });
                }} />
              </label>
            ))}
            {!matches.length && <p className="px-2 py-3 text-sm text-[var(--ink-soft)]">{conversations.length ? "No chats match your search." : "No chats are available to receive this message."}</p>}
          </div>
        </fieldset>
        <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-[var(--line)] pt-3">
          <span className="text-sm text-[var(--ink-soft)]" aria-live="polite">{selectedIds.size ? `${selectedIds.size} selected` : "Choose one or more chats"}</span>
          <Button variant="primary" className="text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-indigo-400" disabled={!selectedIds.size} icon={<Icon name="forward" size="sm" />} onClick={() => onForward(selectedIds)}>Forward</Button>
        </footer>
      </div>
    </dialog>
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
  const [preview, setPreview] = useState<TabId | null>(null);
  const tabs: { id: TabId; label: string; icon: "chat" | "contacts" | "settings" }[] = [
    { id: "chats", label: "Chats", icon: "chat" },
    { id: "contacts", label: "Contacts", icon: "contacts" },
    { id: "settings", label: "Settings", icon: "settings" },
  ];
  const highlighted = preview ?? active;
  const index = tabs.findIndex((tab) => tab.id === highlighted);
  return (
    <nav className="tab-bar" aria-label="Primary navigation"
      onPointerLeave={() => setPreview(null)}
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setPreview(null);
      }}
    >
      <span className="tab-bar-indicator" aria-hidden="true"
        style={{ transform: `translateX(calc(${index * 100}% + ${index * 5}px))` }}
      />
      {tabs.map((tab) => (
        <Button key={tab.id}
          className={`${active === tab.id ? "is-active" : ""} ${highlighted === tab.id ? "is-highlighted" : ""}`}
          aria-current={active === tab.id ? "page" : undefined}
          onPointerEnter={(event) => { if (event.pointerType === "mouse") setPreview(tab.id); }}
          onFocus={(event) => { if (event.currentTarget.matches(":focus-visible")) setPreview(tab.id); }}
          onClick={() => { setPreview(null); onChange(tab.id); }}
          icon={<Icon name={tab.icon} />}
        >
          <span>{tab.label}</span>
        </Button>
      ))}
    </nav>
  );
}
