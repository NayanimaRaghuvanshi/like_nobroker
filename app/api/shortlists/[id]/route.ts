import { json, requireUser } from "@/lib/api";
import { shortlists } from "@/lib/db";

/** `id` is the property id. */
export async function DELETE(_: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  shortlists.remove(auth.user.id, (await params).id);
  return json({ ok: true, ids: shortlists.ids(auth.user.id) });
}
