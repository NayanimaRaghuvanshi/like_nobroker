import { json, requireAdmin } from "@/lib/api";
import { adminStats } from "@/lib/db";

export async function GET() {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;
  return json(adminStats());
}
