import { randomUUID } from 'node:crypto';
import { query } from '../config/database.js';

export function toPublic(user) {
  if (!user) return null;
  return {
    id: user.id,
    _id: user.id,
    name: user.name,
    email: user.email,
    avatar: user.avatar || '',
    status: user.status || '',
    isOnline: user.is_online,
    lastSeen: user.last_seen,
  };
}

export async function findById(id) {
  const { rows } = await query('SELECT * FROM users WHERE id = $1', [id]);
  return rows[0] || null;
}

export async function findByEmail(email) {
  const { rows } = await query('SELECT * FROM users WHERE email = $1', [email]);
  return rows[0] || null;
}

export async function findByGoogleSub(googleSub) {
  const { rows } = await query('SELECT * FROM users WHERE google_sub = $1', [googleSub]);
  return rows[0] || null;
}

export async function findByEmails(emails) {
  const normalized = [...new Set(emails.map((email) => email.trim().toLowerCase()).filter(Boolean))];
  if (!normalized.length) return [];
  const { rows } = await query('SELECT * FROM users WHERE LOWER(email) = ANY($1::text[])', [normalized]);
  return rows;
}

export async function existsByEmail(email) {
  const { rowCount } = await query('SELECT 1 FROM users WHERE email = $1', [email]);
  return rowCount > 0;
}

export async function createUser({ name, email, password, googleSub = null, avatar = '' }) {
  const { rows } = await query(
    'INSERT INTO users (id, name, email, password, google_sub, avatar) VALUES ($1, $2, $3, $4, $5, $6) RETURNING *',
    [randomUUID(), name, email, password, googleSub, avatar],
  );
  return rows[0];
}

export async function listOtherUsers(id) {
  const { rows } = await query('SELECT * FROM users WHERE id <> $1 ORDER BY is_online DESC, name ASC', [id]);
  return rows;
}

export async function updatePresence(id, isOnline) {
  const { rows } = await query('UPDATE users SET is_online = $2, last_seen = NOW(), updated_at = NOW() WHERE id = $1 RETURNING *', [id, isOnline]);
  return rows[0] || null;
}

export async function linkGoogleAccount(id, googleSub, { name, avatar } = {}) {
  const { rows } = await query(
    'UPDATE users SET google_sub = $2, name = COALESCE($3, name), avatar = COALESCE(NULLIF($4, \'\'), avatar), updated_at = NOW() WHERE id = $1 RETURNING *',
    [id, googleSub, name || null, avatar || ''],
  );
  return rows[0] || null;
}

export async function updateProfile(id, { name, avatar }) {
  const { rows } = await query(
    'UPDATE users SET name = COALESCE($2, name), avatar = COALESCE($3, avatar), updated_at = NOW() WHERE id = $1 RETURNING *',
    [id, name ?? null, avatar ?? null],
  );
  return rows[0] || null;
}
