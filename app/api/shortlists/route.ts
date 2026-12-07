import { z } from "zod";
import { apiError, json, parseBody, requireUser, withDb } from "@/lib/api";
import { properties, shortlists } from "@/lib/db";

async function handleGET() {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  return json({ items: shortlists.list(auth.user.id) });
}

async function handlePOST(req: Request) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const body = await parseBody(req, z.object({ property_id: z.string().min(1) }));
  if ("error" in body) return body.error;
  if (!properties.byId(body.data.property_id)) return apiError(404, "Property not found");
  shortlists.add(auth.user.id, body.data.property_id);
  return json({ ok: true, ids: shortlists.ids(auth.user.id) }, 201);
}

export const GET = withDb(handleGET);
export const POST = withDb(handlePOST);
