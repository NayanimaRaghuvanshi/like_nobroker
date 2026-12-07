import { z } from "zod";
import { apiError, json, parseBody, requireUser, withDb } from "@/lib/api";
import { OWNER_PLANS, SEEKER_PLANS } from "@/lib/constants";
import { createOrder } from "@/lib/razorpay";

const schema = z.object({ audience: z.enum(["owners", "seekers"]), plan: z.string(), annual: z.boolean().default(false) });

async function handlePOST(req: Request) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const body = await parseBody(req, schema);
  if ("error" in body) return body.error;
  const plans = body.data.audience === "owners" ? OWNER_PLANS : SEEKER_PLANS;
  const plan = plans.find((p) => p.id === body.data.plan);
  if (!plan || plan.monthly === 0) return apiError(400, "Unknown or free plan");
  const amount = body.data.annual ? Math.round(plan.monthly * 12 * 0.8) : plan.monthly;
  const order = await createOrder(amount, `${auth.user.id}:${plan.id}:${body.data.annual ? "y" : "m"}`);
  return json({ order, plan: plan.id, keyId: process.env.RAZORPAY_KEY_ID ?? null });
}

export const POST = withDb(handlePOST);
