import { apiError, json, parseBody, requireUser, withDb } from "@/lib/api";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { users } from "@/lib/db";
import { rateLimit } from "@/lib/redis";
import { changePasswordSchema } from "@/lib/validations";

/** Change the logged-in user's password. */
async function handlePUT(req: Request) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const body = await parseBody(req, changePasswordSchema);
  if ("error" in body) return body.error;
  const rl = await rateLimit(`pwchange:${auth.user.id}`, 10, 15 * 60 * 1000);
  if (!rl.ok) return apiError(429, "Too many attempts. Try again later.");
  if (auth.user.passwordHash && !(await verifyPassword(body.data.currentPassword ?? "", auth.user.passwordHash))) {
    return apiError(400, "Your current password is incorrect.");
  }
  users.update(auth.user.id, { passwordHash: await hashPassword(body.data.newPassword) });
  return json({ ok: true });
}

export const PUT = withDb(handlePUT);
