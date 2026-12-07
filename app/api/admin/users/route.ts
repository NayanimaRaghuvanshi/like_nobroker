import { json, requireAdmin, withDb } from "@/lib/api";
import { publicUser } from "@/lib/auth";
import { users } from "@/lib/db";

async function handleGET() {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;
  return json({ items: users.all().map(publicUser) });
}

export const GET = withDb(handleGET);
