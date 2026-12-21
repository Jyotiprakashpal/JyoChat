import { randomUUID } from 'node:crypto';
import { query } from '../config/database.js';

function normalizeContacts(contacts) {
  const unique = new Map();
  for (const contact of contacts) {
    const name = typeof contact.name === 'string' ? contact.name.trim().replace(/\s+/g, ' ') : '';
    const email = typeof contact.email === 'string' ? contact.email.trim().toLowerCase() : '';
    if (name && email) unique.set(email, { name, email });
  }
  return [...unique.values()];
}

export async function upsertContacts(ownerId, contacts) {
  const normalized = normalizeContacts(contacts);
  if (normalized.length) {
    await query(
      `INSERT INTO contacts (id, owner_id, name, email)
       SELECT rows.item_id, $1, rows.name, LOWER(rows.email)
       FROM UNNEST($2::text[], $3::text[], $4::text[]) AS rows(item_id, name, email)
       ON CONFLICT (owner_id, email)
       DO UPDATE SET name = EXCLUDED.name, updated_at = NOW()` ,
      [ownerId, normalized.map(() => randomUUID()), normalized.map((item) => item.name), normalized.map((item) => item.email)],
    );
  }
  return listContacts(ownerId);
}

export async function listContacts(ownerId) {
  const { rows } = await query(
    `SELECT c.id AS contact_id, c.name AS contact_name, c.email AS contact_email,
            u.id AS user_id, u.name AS user_name, u.avatar AS user_avatar,
            u.is_online, u.last_seen
       FROM contacts c
       LEFT JOIN users u ON LOWER(u.email) = c.email
      WHERE c.owner_id = $1
      ORDER BY c.name ASC`,
    [ownerId],
  );
  return rows;
}

export async function updateContact(ownerId, contactId, name, email) {
  const { rows } = await query(
    `UPDATE contacts
        SET name = $3, email = LOWER($4), updated_at = NOW()
      WHERE owner_id = $1 AND id = $2
      RETURNING id AS contact_id, name AS contact_name, email AS contact_email`,
    [ownerId, contactId, name, email],
  );
  return rows[0] || null;
}
