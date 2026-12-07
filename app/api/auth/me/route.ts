import { apiError, json, parseBody, requireUser } from "@/lib/api";
import { getCurrentUser, publicUser } from "@/lib/auth";
import { shortlists, users } from "@/lib/db";
import { profileSchema } from "@/lib/validations";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return json({ user: null, shortlist: [] });
  return json({ user: publicUser(user), shortlist: shortlists.ids(user.id) });
}

export async function PUT(req: Request) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const body = await parseBody(req, profileSchema);
  if ("error" in body) return body.error;
  const u = users.update(auth.user.id, { name: body.data.name, email: body.data.email || null, role: body.data.role });
  if (!u) return apiError(404, "User not found");
  return json({ user: publicUser(u) });
}
