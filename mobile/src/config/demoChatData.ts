import type { AuthSession } from '../models/auth';
import type { ApiMessage, Conversation } from '../models/chat';

export function createDemoChatData(currentUser: AuthSession['user']) {
  const people: AuthSession['user'][] = [
    { id: 'demo-maya', _id: 'demo-maya', name: 'Maya Thompson', email: 'maya@demo.jyochat.app', status: 'online', lastSeen: new Date().toISOString() },
    { id: 'demo-design', _id: 'demo-design', name: 'Product Design', email: 'design@demo.jyochat.app', status: 'online' },
    { id: 'demo-liam', _id: 'demo-liam', name: 'Liam Chen', email: 'liam@demo.jyochat.app', status: 'away', lastSeen: '12m ago' },
    { id: 'demo-sofia', _id: 'demo-sofia', name: 'Sofia Rodriguez', email: 'sofia@demo.jyochat.app', status: 'offline', lastSeen: 'Yesterday' },
    { id: 'demo-noah', _id: 'demo-noah', name: 'Noah Williams', email: 'noah@demo.jyochat.app', status: 'online' },
  ];

  const messages = (person: AuthSession['user'], text: string, createdAt: string): ApiMessage => ({
    _id: `demo-message-${person._id}`,
    conversationKey: `demo-conversation-${person._id}`,
    sender: person,
    text,
    type: 'text',
    readBy: [person._id],
    createdAt,
  });

  const conversations: Conversation[] = [
    { _id: 'demo-conversation-demo-maya', participants: [currentUser, people[0]], lastMessage: messages(people[0], 'That sounds perfect. See you then!', '2026-12-18T10:42:00.000Z') },
    { _id: 'demo-conversation-demo-design', participants: [currentUser, people[1]], lastMessage: messages(people[1], 'Noah: I shared the latest concepts', '2026-12-18T09:18:00.000Z') },
    { _id: 'demo-conversation-demo-liam', participants: [currentUser, people[2]], lastMessage: null },
    { _id: 'demo-conversation-demo-sofia', participants: [currentUser, people[3]], lastMessage: messages(people[3], 'Thank you!', '2026-12-15T12:00:00.000Z') },
    { _id: 'demo-conversation-demo-noah', participants: [currentUser, people[4]], lastMessage: messages(people[4], 'typing...', '2026-12-14T12:00:00.000Z') },
  ];

  return { people, conversations };
}
