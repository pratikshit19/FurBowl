import prisma from '../config/database.js';
import { verifyAccessToken } from '../utils/token.js';

export function authenticate(req, res, next) {
  try {
    const token = req.headers.authorization?.startsWith('Bearer ')
      ? req.headers.authorization.slice(7)
      : req.cookies?.accessToken || null;
    if (!token) return res.status(401).json({ error: 'Authentication required' });
    req.userId = verifyAccessToken(token).userId;
    next();
  } catch {
    return res.status(401).json({ error: 'Your session has expired. Please log in again.' });
  }
}

/** Requires authenticated user with ADMIN role in PostgreSQL. */
export async function requireAdmin(req, res, next) {
  try {
    if (!req.userId) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const user = await prisma.user.findUnique({
      where: { id: req.userId },
      select: { id: true, role: true, email: true, name: true },
    });
    if (!user || user.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Admin access required' });
    }
    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
}
