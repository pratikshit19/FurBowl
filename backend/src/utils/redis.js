import Redis from 'ioredis';
import env from '../config/env.js';

const memoryStore = new Map();
let redisClient = null;
let redisReady = false;

if (env.redisUrl) {
  try {
    redisClient = new Redis(env.redisUrl, {
      maxRetriesPerRequest: 2,
      connectTimeout: 3000,
      lazyConnect: true,
      retryStrategy: (times) => (times > 5 ? null : Math.min(times * 250, 2000)),
    });

    redisClient.on('ready', () => {
      redisReady = true;
    });

    redisClient.on('error', (err) => {
      redisReady = false;
      if (env.isDev) {
        console.warn('Redis warning (using memory fallback):', err.message);
      }
    });

    redisClient.connect().catch(() => {
      redisReady = false;
    });
  } catch {
    redisClient = null;
  }
}

function cleanExpiredMemory(key) {
  const entry = memoryStore.get(key);
  if (entry && entry.expiresAt <= Date.now()) {
    memoryStore.delete(key);
    return null;
  }
  return entry || null;
}

/**
 * Store JSON data in Redis (with automatic in-memory fallback) with TTL in seconds.
 */
export async function setExpiringJson(key, value, ttlSeconds) {
  const payload = JSON.stringify(value);
  if (redisClient && redisReady) {
    try {
      await redisClient.set(key, payload, 'EX', ttlSeconds);
      return;
    } catch {
      redisReady = false;
    }
  }
  memoryStore.set(key, {
    value: payload,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

/**
 * Retrieve JSON data by key from Redis or fallback store.
 */
export async function getExpiringJson(key) {
  if (redisClient && redisReady) {
    try {
      const raw = await redisClient.get(key);
      return raw ? JSON.parse(raw) : null;
    } catch {
      redisReady = false;
    }
  }
  const entry = cleanExpiredMemory(key);
  return entry ? JSON.parse(entry.value) : null;
}

/**
 * Delete a key from Redis and fallback store.
 */
export async function deleteKey(key) {
  memoryStore.delete(key);
  if (redisClient && redisReady) {
    try {
      await redisClient.del(key);
    } catch {
      redisReady = false;
    }
  }
}

/**
 * Increment a rate-limit counter in Redis with TTL, falling back to memory.
 */
export async function incrementRateCounter(key, windowMs) {
  const ttlSeconds = Math.max(1, Math.ceil(windowMs / 1000));
  if (redisClient && redisReady) {
    try {
      const count = await redisClient.incr(key);
      if (count === 1) {
        await redisClient.expire(key, ttlSeconds);
      }
      const ttl = await redisClient.ttl(key);
      return {
        count,
        resetAt: Date.now() + Math.max(1, ttl) * 1000,
      };
    } catch {
      redisReady = false;
    }
  }

  const now = Date.now();
  const current = cleanExpiredMemory(key);
  const next = current
    ? { count: current.count + 1, expiresAt: current.expiresAt }
    : { count: 1, expiresAt: now + windowMs };
  memoryStore.set(key, next);
  return { count: next.count, resetAt: next.expiresAt };
}
