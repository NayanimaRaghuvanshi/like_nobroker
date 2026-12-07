import { apiError, json, parseBody, requireUser, withDb } from "@/lib/api";
import { OWNER_PLANS } from "@/lib/constants";
import { properties } from "@/lib/db";
import { parseSearchParams } from "@/lib/search";
import { createPropertySchema } from "@/lib/validations";

async function handleGET(req: Request) {
  const params = parseSearchParams(new URL(req.url).searchParams);
  return json(properties.search(params));
}

async function handlePOST(req: Request) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const body = await parseBody(req, createPropertySchema);
  if ("error" in body) return body.error;
  const d = body.data;

  // Plan limits: active listings and photos per listing.
  const plan = OWNER_PLANS.find((p) => p.id === auth.user.subscriptionPlan) ?? OWNER_PLANS[0];
  const maxListings = plan.features.Listings === "Unlimited" ? Infinity : Number(plan.features.Listings);
  const active = properties.byOwner(auth.user.id).filter((p) => p.status === "active" || p.status === "pending").length;
  if (active >= maxListings) {
    return apiError(402, `Your ${plan.name} plan allows ${maxListings} active listing${maxListings === 1 ? "" : "s"}. Deactivate one or upgrade your plan.`, { upgradeUrl: "/pricing/owners" });
  }
  const maxPhotos = Number(plan.features["Photos per listing"]);
  if (d.photos.length > maxPhotos) {
    return apiError(402, `Your ${plan.name} plan allows up to ${maxPhotos} photos per listing. Remove some photos or upgrade.`, { upgradeUrl: "/pricing/owners" });
  }
  const p = properties.create(auth.user.id, {
    ...d,
    societyName: d.societyName || null,
    addressLine: d.addressLine || null,
    description: d.description || null,
    availableFrom: d.availableImmediately ? null : d.availableFrom,
    smokingAllowed: false,
  });
  return json({ property: p }, 201);
}

export const GET = withDb(handleGET);
export const POST = withDb(handlePOST);
