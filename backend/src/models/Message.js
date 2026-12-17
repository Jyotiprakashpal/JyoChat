import { randomUUID } from 'node:crypto';
import { query } from '../config/database.js';

const messageSelect = `
  SELECT m.*, row_to_json(s) AS sender, row_to_json(r) AS recipient
  FROM messages m
  JOIN users s ON s.id = m.sender_id
  JOIN users r ON r.id = m.recipient_id
`;

export async function findLatest(conversationKey) {
  const { rows } = await query(`${messageSelect} WHERE m.conversation_key = $1 ORDER BY m.created_at DESC LIMIT 1`, [conversationKey]);
  return rows[0] || null;
}

export async function listByConversation(conversationKey) {
  const { rows } = await query(`${messageSelect} WHERE m.conversation_key = $1 ORDER BY m.created_at ASC`, [conversationKey]);
  return rows;
}

export async function listLatestByConversations(userId) {
  const { rows } = await query(`${messageSelect} WHERE m.id IN (
    SELECT DISTINCT ON (conversation_key) id FROM messages
    WHERE sender_id = $1 OR recipient_id = $1
    ORDER BY conversation_key, created_at DESC
  ) ORDER BY m.created_at DESC`, [userId]);
  return rows;
}

export async function createMessage({ conversationKey, senderId, recipientId, text, image, type }) {
  const { rows } = await query(
    'INSERT INTO messages (id, conversation_key, sender_id, recipient_id, text, image, type, read_by) VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING *',
    [randomUUID(), conversationKey, senderId, recipientId, text, image, type, [senderId]],
  );
  const { rows: populated } = await query(`${messageSelect} WHERE m.id = $1`, [rows[0].id]);
  return populated[0];
}

export async function markRead(conversationKey, userId) {
  await query('UPDATE messages SET read_by = CASE WHEN $2 = ANY(read_by) THEN read_by ELSE array_append(read_by, $2) END WHERE conversation_key = $1 AND recipient_id = $2', [conversationKey, userId]);
}
