import { findById } from '../models/User.js';
import { verifyToken } from '../utils/auth.js';

export async function requireAuth(req, res, next) {
  try {
    const header = req.headers.authorization || '';
    if (!header.startsWith('Bearer ')) return res.status(401).json({ message: 'Authentication required' });
    const payload = verifyToken(header.slice(7));
    const user = await findById(payload.id);
    if (!user) return res.status(401).json({ message: 'User account not found' });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: 'Invalid or expired token' });
  }
}
