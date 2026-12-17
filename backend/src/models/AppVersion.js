import { randomUUID } from 'node:crypto';
import { query } from '../config/database.js';

export async function createAppVersion({ platform, version, forceUpdate = false }) {
  const { rows } = await query(
    'INSERT INTO app_versions (id, platform, version, force_update) VALUES ($1, $2, $3, $4) RETURNING *',
    [randomUUID(), platform, version, forceUpdate],
  );
  return rows[0];
}
