import { apiError, json, parseBody, requireUser, withDb } from "@/lib/api";
import { enquiries, properties, users } from "@/lib/db";
import { TEMPLATES, notify } from "@/lib/notifications";
import { rateLimit } from "@/lib/redis";
import { enquirySchema } from "@/lib/validations";
import { bhkLabel } from "@/lib/constants";
import { titleCase } from "@/lib/utils";

async function handlePOST(req: Request) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const rl = await rateLimit(`enq:${auth.user.id}`, 30, 3600 * 1000);
  if (!rl.ok) return apiError(429, "Too many enquiries. Please slow down.");
  const body = await parseBody(req, enquirySchema);
  if ("error" in body) return body.error;
  const p = properties.byId(body.data.propertyId);
  if (!p || p.status !== "active") return apiError(404, "Property not available");
  if (p.ownerId === auth.user.id) return apiError(400, "You can't enquire on your own listing");
  const e = enquiries.create({ ...body.data, seekerId: auth.user.id });
  const owner = users.byId(p.ownerId);
  const title = `${bhkLabel(p.bhkType)} ${titleCase(p.locality)}`;
  await notify(auth.user.id, ["in_app"], TEMPLATES.enquirySent(owner?.name ?? "the owner", title));
  await notify(p.ownerId, ["whatsapp", "push"], TEMPLATES.enquiryReceived(auth.user.name ?? "A seeker", title));
  return json({
    enquiry: e,
    // Contact details are only revealed to logged-in users.
    contact: owner ? { name: owner.name, phone: p.contactPreference === "show_phone" ? owner.phone : null, whatsapp: owner.phone } : null,
  }, 201);
}

export const POST = withDb(handlePOST);
