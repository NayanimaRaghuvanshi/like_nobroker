import { json, requireAdmin, withDb } from "@/lib/api";
import { adminStats } from "@/lib/db";

async function handleGET() {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;
  return json(adminStats());
}

export const GET = withDb(handleGET);
