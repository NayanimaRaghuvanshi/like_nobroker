import "server-only";
import { kv } from "./kv";

/**
 * Fixed-window rate limiting. Shared across instances through Redis when configured,
 * otherwise per-process memory.
 */
const windows = new Map<string, { count: number; reset: number }>();

export async function rateLimit(key: string, limit: number, windowMs: number) {
  if (kv) {
    try {
      const k = `ff:rl:${key}`;
      const [count, ttl] = (await kv.pipeline([["INCR", k], ["PTTL", k]])) as number[];
      if (ttl < 0) await kv.cmd("PEXPIRE", k, windowMs);
      const retryAfter = Math.ceil((ttl > 0 ? ttl : windowMs) / 1000);
      return { ok: count <= limit, remaining: Math.max(0, limit - count), retryAfter };
    } catch (e) {
      console.error("[rate-limit] Redis unavailable, falling back to memory:", e);
    }
  }
  const now = Date.now();
  const w = windows.get(key);
  if (!w || w.reset < now) {
    windows.set(key, { count: 1, reset: now + windowMs });
    return { ok: true, remaining: limit - 1, retryAfter: 0 };
  }
  w.count++;
  return { ok: w.count <= limit, remaining: Math.max(0, limit - w.count), retryAfter: Math.ceil((w.reset - now) / 1000) };
}
