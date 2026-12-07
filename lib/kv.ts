import "server-only";

/**
 * Minimal Upstash Redis REST client (no dependency). Configured by the Vercel
 * "Upstash for Redis" integration (KV_REST_API_*) or directly (UPSTASH_REDIS_REST_*).
 * Returns null when not configured — the app then runs on per-process memory (local dev).
 */
const URL_ = process.env.KV_REST_API_URL || process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.KV_REST_API_TOKEN || process.env.UPSTASH_REDIS_REST_TOKEN;

export type Cmd = (string | number)[];

async function post<T>(path: string, body: unknown): Promise<T> {
  // No explicit `cache` option: this keeps ISR pages static while dynamic routes still fetch per request.
  const res = await fetch(`${URL_}${path}`, {
    method: "POST",
    headers: { authorization: `Bearer ${TOKEN}`, "content-type": "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) throw new Error(`Redis ${res.status}: ${(await res.text()).slice(0, 200)}`);
  return res.json() as Promise<T>;
}

export const kv = URL_ && TOKEN
  ? {
      async cmd<T = unknown>(...args: Cmd): Promise<T> {
        const r = await post<{ result?: T; error?: string }>("", args);
        if (r.error) throw new Error(r.error);
        return r.result as T;
      },
      async pipeline(cmds: Cmd[]): Promise<unknown[]> {
        if (!cmds.length) return [];
        const r = await post<{ result?: unknown; error?: string }[]>("/pipeline", cmds);
        return r.map((x) => {
          if (x.error) throw new Error(x.error);
          return x.result;
        });
      },
    }
  : null;
