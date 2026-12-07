import { z } from "zod";
import { apiError, json, parseBody, requireAdmin, withDb } from "@/lib/api";
import { properties } from "@/lib/db";

async function handlePOST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;
  const body = await parseBody(req, z.object({ reason: z.string().min(3).max(500) }));
  if ("error" in body) return body.error;
  const p = properties.reject((await params).id, body.data.reason);
  if (!p) return apiError(404, "Property not found");
  return json({ property: p });
}

export const POST = withDb(handlePOST);
