import jwt from 'jsonwebtoken';
import { env } from '../config/env.js';

export function createToken(userId) {
  return jwt.sign({ id: userId.toString() }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });
}

export function verifyToken(token) {
  return jwt.verify(token, env.jwtSecret);
}

export function conversationKey(firstId, secondId) {
  return [firstId.toString(), secondId.toString()].sort().join(':');
}

export function serializeMessage(message) {
  const sender = message.sender?.id ? {
    id: message.sender.id,
    _id: message.sender.id,
    name: message.sender.name,
    username: message.sender.username || undefined,
    email: message.sender.email,
    avatar: message.sender.avatar || '',
    status: message.sender.status || '',
    isOnline: message.sender.is_online,
    lastSeen: message.sender.last_seen,
  } : message.sender;
  return {
    _id: message.id,
    conversationKey: message.conversation_key,
    sender,
    text: message.text || '',
    image: message.image || undefined,
    type: message.type,
    readBy: message.read_by || [],
    createdAt: message.created_at,
  };
}
