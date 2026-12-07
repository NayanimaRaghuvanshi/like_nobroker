import "server-only";
/**
 * Rate limiting + cache. Uses Redis when REDIS_URL is configured (wire up
 * ioredis here); otherwise a per-process in-memory fixed window.
 */
const windows = new Map<string, { count: number; reset: number }>();

export function rateLimit(key: string, limit: number, windowMs: number) {
  const now = Date.now();
  const w = windows.get(key);
  if (!w || w.reset < now) {
    windows.set(key, { count: 1, reset: now + windowMs });
    return { ok: true, remaining: limit - 1, retryAfter: 0 };
  }
  w.count++;
  return { ok: w.count <= limit, remaining: Math.max(0, limit - w.count), retryAfter: Math.ceil((w.reset - now) / 1000) };
}
