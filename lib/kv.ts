import "server-only";

/**
 * Minimal Upstash Redis REST client (no dependency). Configured by the Vercel
 * "Upstash for Redis" integration (KV_REST_API_*) or directly (UPSTASH_REDIS_REST_*).
 * Returns null when not configured — the app then runs on per-process memory (local dev).
 */
/**
 * The Vercel integration names the variables after a prefix chosen when connecting
 * (default KV_…; e.g. STORAGE_KV_REST_API_URL with a custom prefix), so accept any of them.
 */
function findEnv(suffixes: string[]) {
  for (const suffix of suffixes) {
    if (process.env[suffix]) return process.env[suffix];
    const key = Object.keys(process.env).find((k) => k.endsWith(`_${suffix}`) && !k.includes("READ_ONLY") && process.env[k]);
    if (key) return process.env[key];
  }
  return undefined;
}
const URL_ = findEnv(["KV_REST_API_URL", "UPSTASH_REDIS_REST_URL"]);
const TOKEN = findEnv(["KV_REST_API_TOKEN", "UPSTASH_REDIS_REST_TOKEN"]);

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
