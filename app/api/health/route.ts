import { json } from "@/lib/api";
import { persistenceEnabled, syncDb } from "@/lib/db";
import { isDemoLogin, smsProvider } from "@/lib/sms";
import { BLOB_ENABLED } from "@/lib/storage";

export const dynamic = "force-dynamic";

/** Setup checklist: what is configured (never the values). Open /api/health after deploying. */
export async function GET() {
  let storage: string = persistenceEnabled ? "redis" : "memory (data is lost on restart; not for production)";
  if (persistenceEnabled) {
    try { await syncDb(); storage = "redis (ok)"; } catch (e) { storage = `redis (ERROR: ${(e as Error).message})`; }
  }
  const sms = smsProvider()?.name ?? null;
  const checks = {
    jwtSecret: !!process.env.JWT_SECRET?.trim(),
    storage,
    uploads: BLOB_ENABLED ? "vercel-blob" : "memory (uploads are lost on restart; not for production)",
    sms: sms ?? (isDemoLogin() ? "none — OTP shown on screen (demo mode)" : "none — OTP login disabled"),
    admins: (process.env.ADMIN_PHONES ?? "").split(",").filter((x) => x.trim()).length,
  };
  const ready = checks.jwtSecret && persistenceEnabled && !storage.includes("ERROR") && BLOB_ENABLED && !!sms && checks.admins > 0;
  return json({ ready, checks });
}
