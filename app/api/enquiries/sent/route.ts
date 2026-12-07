import { json, requireUser, withDb } from "@/lib/api";
import { enquiries, properties } from "@/lib/db";

async function handleGET() {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  return json({ items: enquiries.sent(auth.user.id).map((e) => ({ ...e, property: properties.byId(e.propertyId) })) });
}

export const GET = withDb(handleGET);
