import { json, requireAdmin } from "@/lib/api";
import { publicUser } from "@/lib/auth";
import { users } from "@/lib/db";

export async function GET() {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;
  return json({ items: users.all().map(publicUser) });
}
