import { apiError, json, requireAdmin, withDb } from "@/lib/api";
import { properties } from "@/lib/db";
import { TEMPLATES, notify } from "@/lib/notifications";

async function handlePOST(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;
  const p = properties.update((await params).id, { isVerified: true, status: "active" });
  if (!p) return apiError(404, "Property not found");
  await notify(p.ownerId, ["email", "push"], TEMPLATES.listingVerified());
  return json({ property: p });
}

export const POST = withDb(handlePOST);
