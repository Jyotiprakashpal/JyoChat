import pg from 'pg';
import { env } from './env.js';

const { Pool } = pg;
// Keep API requests from waiting forever when a hosted PostgreSQL connection
// is asleep, dropped, or temporarily unavailable.
export const pool = new Pool({
  connectionString: env.postgresUrl,
  ssl: { rejectUnauthorized: false },
  max: 10,
  idleTimeoutMillis: 30_000,
  connectionTimeoutMillis: 10_000,
  query_timeout: 15_000,
  statement_timeout: 15_000,
  keepAlive: true,
  keepAliveInitialDelayMillis: 10_000,
});

pool.on('error', (error) => {
  console.error('PostgreSQL pool error:', error.message);
});

const transientErrors = new Set(['ECONNRESET', 'ECONNREFUSED', 'ETIMEDOUT', '57P01', '57P02', '57P03']);
const isTransientError = (error) => transientErrors.has(error?.code)
  || /connection terminated|connection reset|socket|timeout/i.test(String(error?.message || ''));

export async function query(text, params) {
  try {
    return await pool.query(text, params);
  } catch (error) {
    if (!isTransientError(error)) throw error;
    await new Promise((resolve) => setTimeout(resolve, 100));
    return pool.query(text, params);
  }
}

export async function connectDatabase() {
  await query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name VARCHAR(80) NOT NULL,
      email VARCHAR(320) NOT NULL UNIQUE,
      password TEXT NOT NULL,
      avatar TEXT NOT NULL DEFAULT '',
      status TEXT NOT NULL DEFAULT 'Available and happy to chat.',
      is_online BOOLEAN NOT NULL DEFAULT FALSE,
      last_seen TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS messages (
      id TEXT PRIMARY KEY,
      conversation_key TEXT NOT NULL,
      sender_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      recipient_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      text TEXT NOT NULL DEFAULT '',
      image TEXT NOT NULL DEFAULT '',
      type VARCHAR(10) NOT NULL DEFAULT 'text',
      read_by TEXT[] NOT NULL DEFAULT '{}',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS contacts (
      id TEXT PRIMARY KEY,
      owner_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      name VARCHAR(80) NOT NULL,
      email VARCHAR(320) NOT NULL,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
      UNIQUE (owner_id, email)
    );
    CREATE TABLE IF NOT EXISTS app_versions (
      id TEXT PRIMARY KEY,
      platform VARCHAR(40) NOT NULL,
      version VARCHAR(40) NOT NULL,
      force_update BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar TEXT NOT NULL DEFAULT '';
    ALTER TABLE users ADD COLUMN IF NOT EXISTS google_sub TEXT UNIQUE;
    ALTER TABLE users DROP COLUMN IF EXISTS username;
    CREATE INDEX IF NOT EXISTS messages_conversation_created_idx ON messages (conversation_key, created_at DESC);
    CREATE INDEX IF NOT EXISTS contacts_owner_idx ON contacts (owner_id);
  `);
  console.log('PostgreSQL connected');
}

export async function disconnectDatabase() {
  await pool.end();
}
