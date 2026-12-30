import Redis from 'ioredis';
import env from '../config/env.js';
import prisma from '../config/database.js';

const memoryStore = new Map();
let redisClient = null;
let redisReady = false;
let otpTableEnsured = false;

async function ensureOtpTable() {
  if (otpTableEnsured) return true;
  try {
    await prisma.$executeRawUnsafe(
      `CREATE TABLE IF NOT EXISTS "otp_verifications" (
        "key" TEXT NOT NULL PRIMARY KEY,
        "payload" TEXT NOT NULL,
        "expires_at" TIMESTAMP(3) NOT NULL,
        "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP
      )`
    );
    otpTableEnsured = true;
    return true;
  } catch {
    return false;
  }
}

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
        console.warn('Redis warning (using PostgreSQL/memory fallback):', err.message);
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
 * Store JSON data in Redis (with durable PostgreSQL fallback, then memory fallback) with TTL in seconds.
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

  const expiresAt = new Date(Date.now() + ttlSeconds * 1000);
  if (await ensureOtpTable()) {
    try {
      await prisma.otpVerification.upsert({
        where: { key },
        create: { key, payload, expiresAt },
        update: { payload, expiresAt },
      });
      return;
    } catch (dbErr) {
      console.warn('OTP PostgreSQL write warning:', dbErr.message);
    }
  }

  memoryStore.set(key, {
    value: payload,
    expiresAt: expiresAt.getTime(),
  });
}

/**
 * Retrieve JSON data by key from Redis, durable PostgreSQL store, or fallback memory store.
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

  if (await ensureOtpTable()) {
    try {
      const row = await prisma.otpVerification.findUnique({ where: { key } });
      if (!row) return null;
      if (row.expiresAt.getTime() <= Date.now()) {
        await prisma.otpVerification.delete({ where: { key } }).catch(() => {});
        return null;
      }
      return JSON.parse(row.payload);
    } catch (dbErr) {
      console.warn('OTP PostgreSQL read warning:', dbErr.message);
    }
  }

  const entry = cleanExpiredMemory(key);
  return entry ? JSON.parse(entry.value) : null;
}

/**
 * Delete a key from Redis, PostgreSQL store, and fallback memory store.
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
  if (await ensureOtpTable()) {
    await prisma.otpVerification.delete({ where: { key } }).catch(() => {});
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
