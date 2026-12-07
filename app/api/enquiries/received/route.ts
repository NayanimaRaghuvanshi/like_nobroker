import { json, requireUser, withDb } from "@/lib/api";
import { enquiries, properties, users } from "@/lib/db";

async function handleGET() {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const items = enquiries.received(auth.user.id).map((e) => {
    const s = users.byId(e.seekerId);
    return { ...e, property: properties.byId(e.propertyId), seeker: s ? { name: s.name, phone: s.phone } : null };
  });
  return json({ items });
}

export const GET = withDb(handleGET);
