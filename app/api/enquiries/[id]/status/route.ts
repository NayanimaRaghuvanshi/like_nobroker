import { z } from "zod";
import { apiError, json, parseBody, requireUser, withDb } from "@/lib/api";
import { enquiries } from "@/lib/db";
import { TEMPLATES, notify } from "@/lib/notifications";

const schema = z.object({
  status: z.enum(["sent", "viewed", "responded", "visit_scheduled", "closed", "declined"]),
  visitDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  visitTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
});

async function handlePUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const e = enquiries.byId((await params).id);
  if (!e) return apiError(404, "Enquiry not found");
  if (e.ownerId !== auth.user.id && e.seekerId !== auth.user.id) return apiError(403, "Forbidden");
  const body = await parseBody(req, schema);
  if ("error" in body) return body.error;
  const updated = enquiries.update(e.id, body.data);
  if (body.data.status === "visit_scheduled" && body.data.visitDate) {
    const when = `${new Date(body.data.visitDate).toDateString()}, ${body.data.visitTime ?? ""}`;
    await notify(e.seekerId, ["whatsapp", "email"], TEMPLATES.visitScheduled(when));
    await notify(e.ownerId, ["whatsapp", "email"], TEMPLATES.visitScheduled(when));
  } else if (body.data.status === "responded") {
    await notify(e.seekerId, ["whatsapp", "push"], TEMPLATES.ownerResponded(auth.user.name ?? "The owner"));
  }
  return json({ enquiry: updated });
}

async function handleDELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const e = enquiries.byId((await params).id);
  if (!e) return apiError(404, "Enquiry not found");
  if (e.seekerId !== auth.user.id) return apiError(403, "Forbidden");
  enquiries.remove(e.id);
  return json({ ok: true });
}

export const PUT = withDb(handlePUT);
export const DELETE = withDb(handleDELETE);
