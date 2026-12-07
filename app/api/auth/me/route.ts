import { apiError, json, parseBody, requireUser, withDb } from "@/lib/api";
import { getCurrentUser, publicUser, withSession } from "@/lib/auth";
import { shortlists, users } from "@/lib/db";
import { profileSchema } from "@/lib/validations";

async function handleGET() {
  const user = await getCurrentUser();
  if (!user) return json({ user: null, shortlist: [] });
  return json({ user: publicUser(user), shortlist: shortlists.ids(user.id) });
}

async function handlePUT(req: Request) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const body = await parseBody(req, profileSchema);
  if ("error" in body) return body.error;
  const u = users.update(auth.user.id, { name: body.data.name, email: body.data.email || null, role: body.data.role });
  if (!u) return apiError(404, "User not found");
  return withSession(u, { user: publicUser(u) });
}

export const GET = withDb(handleGET);
export const PUT = withDb(handlePUT);
