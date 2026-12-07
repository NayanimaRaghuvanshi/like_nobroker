import { json, requireAdmin } from "@/lib/api";
import { properties } from "@/lib/db";

export async function GET(req: Request) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;
  const status = new URL(req.url).searchParams.get("status");
  const items = status === "pending" ? properties.pendingReview() : properties.all().filter((p) => !status || p.status === status);
  return json({ items: items.slice(0, 200), total: items.length });
}
