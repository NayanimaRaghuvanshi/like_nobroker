import { json } from "@/lib/api";
import { isDemoMode } from "@/lib/auth";
import { persistenceEnabled, syncDb } from "@/lib/db";
import { BLOB_ENABLED } from "@/lib/storage";

export const dynamic = "force-dynamic";

/** Setup checklist: what is configured (never the values). Open /api/health after deploying. */
export async function GET() {
  let storage: string = persistenceEnabled ? "redis" : "memory (data is lost on restart; not for production)";
  if (persistenceEnabled) {
    try { await syncDb(); storage = "redis (ok)"; } catch (e) { storage = `redis (ERROR: ${(e as Error).message})`; }
  }
  const jwt = !!process.env.JWT_SECRET?.trim();
  const admins = (process.env.ADMIN_PHONES ?? "").split(",").filter((x) => x.trim()).length;
  const checks = {
    login: "mobile number + password",
    jwtSecret: jwt ? "set" : isDemoMode() ? "not set (demo mode uses a built-in key)" : "MISSING — login will fail until JWT_SECRET is set",
    storage,
    uploads: BLOB_ENABLED ? "vercel-blob" : "memory (uploads are lost on restart; not for production)",
    admins,
    demoMode: isDemoMode(),
  };
  const ready = jwt && persistenceEnabled && !storage.includes("ERROR") && BLOB_ENABLED && admins > 0;
  return json({ ready, checks });
}
