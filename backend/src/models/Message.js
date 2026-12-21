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

function encodeCursor(row) {
  return Buffer.from(JSON.stringify({ createdAt: row.created_at, id: row.id })).toString('base64url');
}

function decodeCursor(cursor) {
  if (!cursor) return null;
  try {
    const value = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8'));
    return value?.createdAt && value?.id ? value : null;
  } catch {
    return null;
  }
}

export async function listByConversation(conversationKey, { cursor, limit = 50 } = {}) {
  const decoded = decodeCursor(cursor);
  const pageSize = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const values = [conversationKey];
  const cursorClause = decoded ? 'AND (m.created_at, m.id) < ($2::timestamptz, $3::uuid)' : '';
  if (decoded) values.push(decoded.createdAt, decoded.id);
  values.push(pageSize + 1);
  const limitParam = `$${values.length}`;
  const { rows } = await query(
    `${messageSelect} WHERE m.conversation_key = $1 ${cursorClause} ORDER BY m.created_at DESC, m.id DESC LIMIT ${limitParam}`,
    values,
  );
  const hasMore = rows.length > pageSize;
  const page = rows.slice(0, pageSize).reverse();
  return { items: page, nextCursor: hasMore && page.length ? encodeCursor(page[0]) : null, hasMore };
}

export async function listLatestByConversations(userId, { cursor, limit = 50 } = {}) {
  const decoded = decodeCursor(cursor);
  const pageSize = Math.min(Math.max(Number(limit) || 50, 1), 100);
  const values = [userId];
  const cursorClause = decoded ? 'WHERE (latest.created_at, latest.id) < ($2::timestamptz, $3::uuid)' : '';
  if (decoded) values.push(decoded.createdAt, decoded.id);
  values.push(pageSize + 1);
  const limitParam = `$${values.length}`;
  const { rows } = await query(`
    WITH latest AS (
      SELECT DISTINCT ON (conversation_key) *
      FROM messages
      WHERE sender_id = $1 OR recipient_id = $1
      ORDER BY conversation_key, created_at DESC, id DESC
    )
    ${messageSelect.replace('FROM messages m', 'FROM latest m')}
    ${cursorClause}
    ORDER BY m.created_at DESC, m.id DESC
    LIMIT ${limitParam}
  `, values);
  const hasMore = rows.length > pageSize;
  const page = rows.slice(0, pageSize);
  return { items: page, nextCursor: hasMore && page.length ? encodeCursor(page[page.length - 1]) : null, hasMore };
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
