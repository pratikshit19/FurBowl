import { incrementRateCounter } from '../utils/redis.js';

/** Rate limiter backed by Redis with automatic in-memory fallback. */
export function rateLimit({ windowMs, max, key = (req) => req.ip }) {
  return async (req, res, next) => {
    try {
      const bucketKey = `rl:${req.path}:${key(req)}`;
      const { count, resetAt } = await incrementRateCounter(bucketKey, windowMs);
      if (count > max) {
        res.set('Retry-After', String(Math.max(1, Math.ceil((resetAt - Date.now()) / 1000))));
        return res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
      }
      next();
    } catch {
      next();
    }
  };
}
