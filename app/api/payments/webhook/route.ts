import { apiError, json, withDb } from "@/lib/api";
import { verifyWebhook } from "@/lib/razorpay";

async function handlePOST(req: Request) {
  const raw = await req.text();
  if (!verifyWebhook(raw, req.headers.get("x-razorpay-signature") ?? "")) return apiError(401, "Invalid signature");
  const event = JSON.parse(raw) as { event: string };
  // Handle subscription.charged / subscription.cancelled / payment.failed here.
  return json({ received: event.event });
}

export const POST = withDb(handlePOST);
