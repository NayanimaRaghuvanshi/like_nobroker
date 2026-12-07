import { apiError, json, requireUser } from "@/lib/api";
import { alerts } from "@/lib/db";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const a = alerts.byId((await params).id);
  if (!a || a.userId !== auth.user.id) return apiError(404, "Alert not found");
  return json({ items: alerts.matches(a) });
}
