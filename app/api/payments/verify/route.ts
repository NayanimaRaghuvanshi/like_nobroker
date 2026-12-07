import { z } from "zod";
import { apiError, json, parseBody, requireUser, withDb } from "@/lib/api";
import { withSession } from "@/lib/auth";
import { users } from "@/lib/db";
import { verifySignature } from "@/lib/razorpay";

const schema = z.object({
  orderId: z.string(),
  paymentId: z.string(),
  signature: z.string(),
  plan: z.enum(["basic", "premium", "enterprise", "unlimited"]),
});

async function handlePOST(req: Request) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const body = await parseBody(req, schema);
  if ("error" in body) return body.error;
  const { orderId, paymentId, signature, plan } = body.data;
  if (!verifySignature(orderId, paymentId, signature)) return apiError(400, "Payment verification failed");
  const u = users.update(auth.user.id, { subscriptionPlan: plan });
  return u ? withSession(u, { ok: true, plan }) : json({ ok: true, plan });
}

export const POST = withDb(handlePOST);
