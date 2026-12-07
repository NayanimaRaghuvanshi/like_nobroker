import { json, requireUser } from "@/lib/api";
import { properties } from "@/lib/db";

export async function GET() {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  return json({ items: properties.byOwner(auth.user.id) });
}
