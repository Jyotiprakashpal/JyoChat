// MVC Model: shared domain types and local seed data. This layer has no UI knowledge.
export type Presence = "online" | "away" | "offline";
export type TabId = "chats" | "contacts" | "settings";
export type ChatTheme = "dune" | "ocean" | "lilac" | "midnight";
export type ChatFilter = "all" | "unread" | "groups" | `list-${string}`;

export interface Contact {
  id: string;
  name: string;
  initials: string;
  color: string;
  presence: Presence;
  lastSeen?: string;
  avatarUrl?: string;
}

export interface Conversation {
  id: string;
  contact: Contact;
  preview: string;
  time: string;
  unread: number;
  pinned?: boolean;
  muted?: boolean;
  typing?: boolean;
  group?: boolean;
  memberIds?: string[];
}

export interface Reaction {
  symbol: string;
  count: number;
  reactedByMe?: boolean;
}

export const reactionOptions = [
  { symbol: "👍", label: "Thumbs up" },
  { symbol: "❤️", label: "Heart" },
  { symbol: "😂", label: "Laughing" },
  { symbol: "😮", label: "Surprised" },
  { symbol: "😢", label: "Sad" },
  { symbol: "🙏", label: "Folded hands" },
] as const;

export type ReactionEmoji = (typeof reactionOptions)[number]["symbol"];

export interface MessageQuote {
  messageId: string;
  author: string;
  preview: string;
}

export interface Message {
  id: string;
  sender: "me" | "other";
  text?: string;
  time: string;
  status?: "sent" | "delivered" | "read";
  replyTo?: MessageQuote;
  forwarded?: boolean;
  attachment?: {
    kind: "image" | "file" | "voice";
    name?: string;
    meta?: string;
  };
  reactions?: Reaction[];
  edited?: boolean;
}

export function messagePreview(message: Message) {
  if (message.text) return message.text;
  if (message.attachment?.kind === "voice") return "Voice note";
  return message.attachment?.name || (message.attachment?.kind === "image" ? "Photo" : "Attachment");
}

const colors = ["violet", "amber", "rose", "sky", "emerald"];

export const conversations: Conversation[] = [
  {
    id: "maya",
    contact: { id: "maya", name: "Maya Thompson", initials: "MT", color: colors[0], presence: "online" },
    preview: "That sounds perfect. See you then!",
    time: "10:42",
    unread: 0,
    pinned: true,
  },
  {
    id: "design",
    contact: { id: "design", name: "Product Design", initials: "PD", color: colors[4], presence: "online" },
    preview: "Noah: I shared the latest concepts",
    time: "9:18",
    unread: 4,
    pinned: true,
    group: true,
    memberIds: ["maya", "liam", "noah"],
  },
  {
    id: "liam",
    contact: { id: "liam", name: "Liam Chen", initials: "LC", color: colors[1], presence: "away", lastSeen: "12m ago" },
    preview: "Photo",
    time: "Yesterday",
    unread: 2,
  },
  {
    id: "sofia",
    contact: { id: "sofia", name: "Sofia Rodriguez", initials: "SR", color: colors[2], presence: "offline", lastSeen: "Yesterday" },
    preview: "Thank you!",
    time: "Mon",
    unread: 0,
  },
  {
    id: "noah",
    contact: { id: "noah", name: "Noah Williams", initials: "NW", color: colors[3], presence: "online" },
    preview: "typing…",
    time: "Sun",
    unread: 0,
    typing: true,
    muted: true,
  },
];

export const initialMessages: Record<string, Message[]> = {
  maya: [
    { id: "m1", sender: "other", text: "Hey! How's your morning going?", time: "10:31" },
    {
      id: "m2",
      sender: "me",
      text: "Pretty good! Just wrapped up the new onboarding flow.",
      time: "10:34",
      status: "read",
    },
    {
      id: "m3",
      sender: "me",
      attachment: { kind: "image", name: "Onboarding explorations", meta: "2 images" },
      text: "Here’s a quick preview",
      time: "10:35",
      status: "read",
    },
    {
      id: "m4",
      sender: "other",
      replyTo: { messageId: "m2", author: "You", preview: "Pretty good! Just wrapped up the new onboarding flow." },
      text: "This looks so clean! The progress indicator is a great touch.",
      time: "10:39",
      reactions: [{ symbol: "❤️", count: 2 }],
    },
    {
      id: "m5",
      sender: "me",
      text: "Thanks! Want to review the full flow at 2?",
      time: "10:41",
      status: "read",
    },
    { id: "m6", sender: "other", text: "That sounds perfect. See you then!", time: "10:42" },
  ],
};

export const contacts: Contact[] = [
  ...conversations.map((item) => item.contact),
  { id: "ava", name: "Ava Patel", initials: "AP", color: "rose", presence: "online" },
  { id: "ethan", name: "Ethan Brooks", initials: "EB", color: "sky", presence: "offline", lastSeen: "3h ago" },
];
