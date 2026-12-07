import { apiError, json, requireUser, withDb } from "@/lib/api";
import { alerts } from "@/lib/db";

async function handleGET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const a = alerts.byId((await params).id);
  if (!a || a.userId !== auth.user.id) return apiError(404, "Alert not found");
  return json({ items: alerts.matches(a) });
}

export const GET = withDb(handleGET);
