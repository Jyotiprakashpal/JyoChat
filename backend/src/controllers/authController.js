import bcrypt from 'bcryptjs';
import { createUser, existsByEmail, findByEmail, toPublic, updatePresence } from '../models/User.js';
import { createToken } from '../utils/auth.js';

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
