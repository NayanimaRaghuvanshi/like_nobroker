import { apiError, json, parseBody, requireUser, withDb } from "@/lib/api";
import { alerts } from "@/lib/db";
import { alertSchema } from "@/lib/validations";

type Ctx = { params: Promise<{ id: string }> };

async function own(ctx: Ctx) {
  const auth = await requireUser();
  if ("error" in auth) return auth;
  const a = alerts.byId((await ctx.params).id);
  if (!a || a.userId !== auth.user.id) return { error: apiError(404, "Alert not found") };
  return { alert: a };
}

async function handlePUT(req: Request, ctx: Ctx) {
  const r = await own(ctx);
  if ("error" in r) return r.error;
  const body = await parseBody(req, alertSchema.partial());
  if ("error" in body) return body.error;
  return json({ alert: alerts.update(r.alert.id, body.data) });
}

async function handleDELETE(_: Request, ctx: Ctx) {
  const r = await own(ctx);
  if ("error" in r) return r.error;
  alerts.remove(r.alert.id);
  return json({ ok: true });
}

export const PUT = withDb(handlePUT);
export const DELETE = withDb(handleDELETE);
