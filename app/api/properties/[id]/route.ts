import { apiError, json, requireUser, withDb } from "@/lib/api";
import { properties } from "@/lib/db";

type Ctx = { params: Promise<{ id: string }> };

async function handleGET(_: Request, { params }: Ctx) {
  const p = properties.byId((await params).id);
  if (!p) return apiError(404, "Property not found");
  return json({ property: p });
}


async function handlePUT(req: Request, { params }: Ctx) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const p = properties.byId((await params).id);
  if (!p) return apiError(404, "Property not found");
  if (p.ownerId !== auth.user.id && auth.user.role !== "admin") return apiError(403, "Not your listing");
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return apiError(400, "Invalid JSON body");
  // Owners may toggle status between active / deactivated / rented and edit pricing + description.
  const allowed: Record<string, unknown> = {};
  if (typeof body.status === "string" && ["active", "deactivated", "rented"].includes(body.status)) allowed.status = body.status;
  if (typeof body.monthlyRent === "number" && body.monthlyRent >= 1000) allowed.monthlyRent = body.monthlyRent;
  if (typeof body.maintenance === "number" && body.maintenance >= 0) allowed.maintenance = body.maintenance;
  if (typeof body.description === "string") allowed.description = body.description.slice(0, 500);
  return json({ property: properties.update(p.id, allowed) });
}

async function handleDELETE(_: Request, { params }: Ctx) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const p = properties.byId((await params).id);
  if (!p) return apiError(404, "Property not found");
  if (p.ownerId !== auth.user.id && auth.user.role !== "admin") return apiError(403, "Not your listing");
  return json({ property: properties.update(p.id, { status: "deactivated" }) });
}

export const GET = withDb(handleGET);
export const PUT = withDb(handlePUT);
export const DELETE = withDb(handleDELETE);
