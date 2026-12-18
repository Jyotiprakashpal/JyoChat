import { env } from '../config/env.js';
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
  const latest = await listLatestByConversations(req.user.id);
  const result = await Promise.all(latest.map(async (last) => ({
    _id: last.conversation_key,
    participants: (await participantsForKey(last.conversation_key)).map(toPublic),
    lastMessage: serializeMessage(last),
  })));
  res.json(result);
}

export async function listMessages(req, res) {
  const key = await getAuthorizedKey(req, req.params.conversationId);
  if (!key) return res.status(403).json({ message: 'Conversation access denied' });
  res.json((await listByConversation(key)).map(serializeMessage));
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
  req.io.to(`conversation:${key}`).emit('message:new', serialized);
  req.io.to(`user:${recipientId}`).emit('notification:new', { type: 'message', conversationId: key, message: serialized });
}

export async function markRead(req, res) {
  const key = await getAuthorizedKey(req, req.params.conversationId);
  if (!key) return res.status(403).json({ message: 'Conversation access denied' });
  await markMessagesRead(key, req.user.id);
  req.io.to(`conversation:${key}`).emit('message:read', { conversationId: key, userId: req.user.id });
  res.json({ ok: true });
}
