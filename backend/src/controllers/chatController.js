import { env } from '../config/env.js';
import { listContacts as getContacts, updateContact as updateSavedContact, upsertContacts } from '../models/Contact.js';
import { createMessage, findLatest, listByConversation, listLatestByConversations, markRead as markMessagesRead } from '../models/Message.js';
import { findById, listOtherUsers, toPublic, updateProfile as updateUserProfile } from '../models/User.js';
import { conversationKey, serializeMessage } from '../utils/auth.js';

async function participantsForKey(key) {
  const users = await Promise.all(key.split(':').map((id) => findById(id)));
  return users.filter(Boolean);
}

async function getAuthorizedKey(req, conversationId) {
  const participants = await participantsForKey(conversationId);
  return participants.length === 2 && participants.some((user) => user.id === req.user.id) ? conversationId : null;
}

export async function listUsers(req, res) {
  res.json((await listOtherUsers(req.user.id)).map(toPublic));
}

export async function syncContacts(req, res) {
  const contacts = Array.isArray(req.body.contacts) ? req.body.contacts : [];
  if (contacts.length > 500) return res.status(400).json({ message: 'You can sync up to 500 contacts at a time' });
  res.json((await upsertContacts(req.user.id, contacts)).map((contact) => serializeContact(contact, req.user.id)));
}

function serializeContact(contact, ownerId) {
  const registered = Boolean(contact.user_id);
  return {
    id: contact.contact_id,
    contactId: contact.contact_id,
    name: contact.contact_name,
    email: contact.contact_email,
    registered,
    registeredUserId: contact.user_id || undefined,
    isCurrentUser: contact.user_id === ownerId,
    avatar: contact.user_avatar || '',
    isOnline: registered ? Boolean(contact.is_online) : false,
    lastSeen: contact.last_seen || undefined,
  };
}

export async function listContacts(req, res) {
  res.json((await getContacts(req.user.id)).map((contact) => serializeContact(contact, req.user.id)));
}

export async function updateContact(req, res) {
  const name = typeof req.body.name === 'string' ? req.body.name.trim().replace(/\s+/g, ' ') : '';
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  if (!name || name.length > 80) return res.status(400).json({ message: 'Contact name is required and must be 80 characters or fewer' });
  if (!email || email.length > 320 || !/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ message: 'A valid contact email is required' });
  try {
    const contact = await updateSavedContact(req.user.id, req.params.contactId, name, email);
    if (!contact) return res.status(404).json({ message: 'Contact not found' });
    res.json(serializeContact(contact, req.user.id));
  } catch (error) {
    if (error?.code === '23505') return res.status(409).json({ message: 'A contact with this email already exists' });
    throw error;
  }
}

export async function updateProfile(req, res) {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : undefined;
  const avatar = typeof req.body.avatar === 'string' ? req.body.avatar : undefined;
  if (name !== undefined && (name.length < 2 || name.length > 80)) return res.status(400).json({ message: 'Name must be between 2 and 80 characters' });
  if (avatar !== undefined && avatar && (!avatar.startsWith('data:image/') || Buffer.byteLength(avatar, 'utf8') > Math.ceil(env.maxImageBytes * 1.4))) return res.status(413).json({ message: 'Profile image must be a valid base64 image under 8 MB' });
  const user = await updateUserProfile(req.user.id, { name, avatar });
  if (!user) return res.status(404).json({ message: 'User account not found' });
  res.json(toPublic(user));
}

export async function createConversation(req, res) {
  const other = await findById(req.body.userId);
  if (!other) return res.status(404).json({ message: 'User not found' });
  const key = conversationKey(req.user.id, other.id);
  const lastMessage = await findLatest(key);
  res.json({ _id: key, participants: [toPublic(req.user), toPublic(other)], lastMessage: lastMessage ? serializeMessage(lastMessage) : null });
}

export async function listConversations(req, res) {
  const page = await listLatestByConversations(req.user.id, { cursor: req.query.cursor, limit: req.query.limit });
  const result = await Promise.all(page.items.map(async (last) => ({
    _id: last.conversation_key,
    participants: (await participantsForKey(last.conversation_key)).map(toPublic),
    lastMessage: serializeMessage(last),
  })));
  res.json({ items: result, nextCursor: page.nextCursor, hasMore: page.hasMore });
}

export async function listMessages(req, res) {
  const key = await getAuthorizedKey(req, req.params.conversationId);
  if (!key) return res.status(403).json({ message: 'Conversation access denied' });
  const page = await listByConversation(key, { cursor: req.query.cursor, limit: req.query.limit });
  res.json({ items: page.items.map(serializeMessage), nextCursor: page.nextCursor, hasMore: page.hasMore });
}

export async function sendMessage(req, res) {
  const key = await getAuthorizedKey(req, req.params.conversationId);
  if (!key) return res.status(403).json({ message: 'Conversation access denied' });
  const text = typeof req.body.text === 'string' ? req.body.text.trim() : '';
  const image = typeof req.body.image === 'string' ? req.body.image : '';
  if (!text && !image) return res.status(400).json({ message: 'Message text or image is required' });
  if (image && (!image.startsWith('data:image/') || Buffer.byteLength(image, 'utf8') > Math.ceil(env.maxImageBytes * 1.4))) return res.status(413).json({ message: 'Image must be a valid base64 image under 8 MB' });
  const recipientId = key.split(':').find((id) => id !== req.user.id);
  const message = await createMessage({ conversationKey: key, senderId: req.user.id, recipientId, text, image, type: image ? 'image' : 'text' });
  const serialized = serializeMessage(message);
  res.status(201).json(serialized);
  if (req.io) {
    req.io.to(`conversation:${key}`).emit('message:new', serialized);
    req.io.to(`user:${recipientId}`).emit('notification:new', { type: 'message', conversationId: key, message: serialized });
  }
}

export async function markRead(req, res) {
  const key = await getAuthorizedKey(req, req.params.conversationId);
  if (!key) return res.status(403).json({ message: 'Conversation access denied' });
  await markMessagesRead(key, req.user.id);
  req.io.to(`conversation:${key}`).emit('message:read', { conversationId: key, userId: req.user.id });
  res.json({ ok: true });
}
