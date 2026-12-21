import bcrypt from 'bcryptjs';
import { randomUUID } from 'node:crypto';
import { OAuth2Client } from 'google-auth-library';
import { createUser, existsByEmail, findByEmail, findByGoogleSub, linkGoogleAccount, toPublic, updatePresence } from '../models/User.js';
import { createToken } from '../utils/auth.js';
import { env } from '../config/env.js';

const googleClient = new OAuth2Client();

function session(user) {
  return { token: createToken(user.id), user: toPublic(user) };
}

export async function register(req, res) {
  const { name, email, password } = req.body;
  if (!name?.trim() || !email?.trim() || !password) return res.status(400).json({ message: 'Name, email, and password are required' });
  if (password.length < 6) return res.status(400).json({ message: 'Password must be at least 6 characters' });
  const normalizedEmail = email.trim().toLowerCase();
  if (await existsByEmail(normalizedEmail)) return res.status(409).json({ message: 'Email is already registered' });
  const user = await createUser({ name: name.trim(), email: normalizedEmail, password: await bcrypt.hash(password, 12) });
  return res.status(201).json(session(user));
}

export async function login(req, res) {
  const { email, password } = req.body;
  const user = await findByEmail(email?.trim().toLowerCase());
  if (!user || !(await bcrypt.compare(password || '', user.password))) return res.status(401).json({ message: 'Invalid email or password' });
  const onlineUser = await updatePresence(user.id, true);
  return res.json(session(onlineUser));
}

export async function googleLogin(req, res) {
  if (!env.googleClientId) return res.status(503).json({ message: 'Google sign-in is not configured on this server' });
  const credential = typeof req.body.credential === 'string' ? req.body.credential : '';
  if (!credential) return res.status(400).json({ message: 'Google credential is required' });

  try {
    const ticket = await googleClient.verifyIdToken({ idToken: credential, audience: env.googleClientId });
    const payload = ticket.getPayload();
    if (!payload?.sub || !payload.email || payload.email_verified !== true) {
      return res.status(401).json({ message: 'Google account email could not be verified' });
    }

    const email = payload.email.trim().toLowerCase();
    let user = await findByGoogleSub(payload.sub);
    if (!user) user = await findByEmail(email);
    if (user) {
      user = await linkGoogleAccount(user.id, payload.sub, { name: payload.name, avatar: payload.picture });
    } else {
      user = await createUser({
        name: (payload.name || email.split('@')[0]).trim().slice(0, 80),
        email,
        password: await bcrypt.hash(`google:${payload.sub}:${crypto.randomUUID()}`, 12),
        googleSub: payload.sub,
        avatar: payload.picture || '',
      });
    }
    const onlineUser = await updatePresence(user.id, true);
    return res.json(session(onlineUser));
  } catch (error) {
    console.error('Google sign-in failed:', error.message);
    return res.status(401).json({ message: 'Google sign-in could not be verified' });
  }
}
