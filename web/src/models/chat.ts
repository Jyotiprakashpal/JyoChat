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
  email?: string;
  registered?: boolean;
    registeredUserId?: string;
    isCurrentUser?: boolean;
    contactId?: string;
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
    time: "10:12",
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
  liam: [
    { id: "liam-1", sender: "other", text: "Morning! Did you get a chance to look at the mobile layouts?", time: "9:02" },
    { id: "liam-2", sender: "me", text: "Yep. The smaller layout feels much better now. I’d give the header a bit more breathing room.", time: "9:05", status: "read" },
    { id: "liam-3", sender: "other", text: "Good call. I’ll check it on my phone before the review.", time: "9:07" },
    { id: "liam-4", sender: "other", text: "Do you have ten minutes to go over the handoff?", time: "9:08" },
    {
      id: "liam-5", sender: "me", text: "I’m free at 10. Let’s start with the chat header and bottom tabs.", time: "9:10", status: "read",
      replyTo: { messageId: "liam-4", author: "Liam Chen", preview: "Do you have ten minutes to go over the handoff?" },
    },
    { id: "liam-6", sender: "other", text: "10 works. I’ll bring the checklist.", time: "9:13", reactions: [{ symbol: "👍", count: 1 }] },
    {
      id: "liam-7", sender: "other", text: "Here’s the latest checklist.", time: "9:19",
      attachment: { kind: "file", name: "Mobile handoff checklist.pdf", meta: "248 KB" },
    },
    { id: "liam-8", sender: "me", text: "Got it. Can we add keyboard navigation to the test list?", time: "9:24", status: "read" },
    { id: "liam-9", sender: "other", text: "Added it, along with a check for longer contact names.", time: "9:27" },
    { id: "liam-10", sender: "me", text: "Perfect. I’ll bring the dark theme screenshots too.", time: "9:30", status: "read" },
    { id: "liam-11", sender: "other", text: "Thanks for the review! The header now fits on the smaller screen.", time: "10:08" },
    { id: "liam-12", sender: "me", text: "Nice. Send me a screenshot when you have one.", time: "10:09", status: "read" },
    { id: "liam-13", sender: "other", text: "Just took one on my phone. The spacing looks right now.", time: "10:11" },
    { id: "liam-14", sender: "other", attachment: { kind: "image", name: "Photo", meta: "1 image" }, time: "10:12" },
  ],
};

const demoContactNames = [
  "Aarav Mehta", "Isabella Rossi", "Oliver Bennett", "Amara Okafor", "Zoe Martin",
  "Kabir Shah", "Hana Kim", "Leo Garcia", "Priya Nair", "Lucas Almeida",
  "Nora Fischer", "Samir Khan", "Chloe Dubois", "Daniel Park", "Aisha Rahman",
  "Mateo Silva", "Emma Wilson", "Yuki Tanaka", "Rohan Iyer", "Layla Hassan",
  "Elena Petrova", "Finn O’Connor", "Neha Kapoor", "Julian Rivera", "Mila Novak",
  "Arjun Rao", "Lina Haddad", "Oscar Lindberg", "Keira Murphy", "Theo Laurent",
  "Anika Das", "Jasper Reed", "Ines Costa", "Muhammad Ali", "Eva van Dijk",
  "Meera Joshi", "Ben Carter", "Rosa Morales", "Minh Nguyen", "Sana Malik",
];
const demoPresences: Presence[] = ["online", "offline", "away", "online", "offline"];
const demoEmail = (name: string) => `${name.toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, ".")}@example.com`;

export const contacts: Contact[] = [
  ...conversations.map(({ contact, group }) => group ? contact : { ...contact, email: demoEmail(contact.name) }),
  { id: "ava", name: "Ava Patel", email: demoEmail("Ava Patel"), initials: "AP", color: "rose", presence: "online" },
  { id: "ethan", name: "Ethan Brooks", email: demoEmail("Ethan Brooks"), initials: "EB", color: "sky", presence: "offline", lastSeen: "3h ago" },
  ...demoContactNames.map((name, index): Contact => {
    const presence = demoPresences[index % demoPresences.length];
    return {
      id: `demo-contact-${index + 1}`,
      name,
      email: demoEmail(name),
      initials: name.split(" ").slice(0, 2).map((part) => part[0]).join(""),
      color: colors[index % colors.length],
      presence,
      lastSeen: presence === "away" ? `${12 + index}m ago` : presence === "offline" ? `${1 + index % 5}h ago` : undefined,
    };
  }),
];
