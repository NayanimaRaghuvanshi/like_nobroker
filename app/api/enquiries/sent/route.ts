import { json, requireUser } from "@/lib/api";
import { enquiries, properties } from "@/lib/db";

export async function GET() {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  return json({ items: enquiries.sent(auth.user.id).map((e) => ({ ...e, property: properties.byId(e.propertyId) })) });
}
