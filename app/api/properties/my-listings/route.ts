import { json, requireUser, withDb } from "@/lib/api";
import { properties } from "@/lib/db";

async function handleGET() {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  return json({ items: properties.byOwner(auth.user.id) });
}

export const GET = withDb(handleGET);
