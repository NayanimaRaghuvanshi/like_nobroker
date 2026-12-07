import { apiError, json, requireUser, withDb } from "@/lib/api";
import { properties } from "@/lib/db";

/** Boost requires an active paid plan (Premium/Enterprise) or a one-off payment verified via /api/payments/verify. */
async function handlePOST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const p = properties.byId((await params).id);
  if (!p) return apiError(404, "Property not found");
  if (p.ownerId !== auth.user.id) return apiError(403, "Not your listing");
  if (!["premium", "enterprise"].includes(auth.user.subscriptionPlan)) {
    return apiError(402, "Boost is available on Premium and Enterprise plans", { upgradeUrl: "/pricing/owners" });
  }
  return json({ property: properties.boost(p.id) });
}

export const POST = withDb(handlePOST);
