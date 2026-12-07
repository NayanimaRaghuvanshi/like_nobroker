import { z } from "zod";
import { apiError, json, parseBody, requireUser } from "@/lib/api";
import { users } from "@/lib/db";
import { verifySignature } from "@/lib/razorpay";

const schema = z.object({
  orderId: z.string(),
  paymentId: z.string(),
  signature: z.string(),
  plan: z.enum(["basic", "premium", "enterprise", "unlimited"]),
});

export async function POST(req: Request) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const body = await parseBody(req, schema);
  if ("error" in body) return body.error;
  const { orderId, paymentId, signature, plan } = body.data;
  if (!verifySignature(orderId, paymentId, signature)) return apiError(400, "Payment verification failed");
  users.update(auth.user.id, { subscriptionPlan: plan });
  return json({ ok: true, plan });
}
