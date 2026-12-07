import { apiError, json, parseBody, requireUser, withDb } from "@/lib/api";
import { alerts } from "@/lib/db";
import { alertSchema } from "@/lib/validations";

const LIMITS: Record<string, number> = { free: 1, basic: 5 };

async function handleGET() {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  return json({ items: alerts.list(auth.user.id).map((a) => ({ ...a, matchCount: alerts.matches(a).length })) });
}

async function handlePOST(req: Request) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const limit = LIMITS[auth.user.subscriptionPlan] ?? Infinity;
  if (alerts.list(auth.user.id).length >= limit) {
    return apiError(402, `Your ${auth.user.subscriptionPlan} plan allows ${limit} search alert${limit === 1 ? "" : "s"}. Upgrade for more.`);
  }
  const body = await parseBody(req, alertSchema);
  if ("error" in body) return body.error;
  return json({ alert: alerts.create(auth.user.id, body.data) }, 201);
}

export const GET = withDb(handleGET);
export const POST = withDb(handlePOST);
