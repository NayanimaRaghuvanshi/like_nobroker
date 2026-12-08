import { apiError, parseBody, withDb } from "@/lib/api";
import { DEMO_PHONES, hashPassword, isAdminPhone, isDemoMode, publicUser, withSession } from "@/lib/auth";
import { clientIp } from "@/lib/client-ip";
import { users } from "@/lib/db";
import { rateLimit } from "@/lib/redis";
import { registerSchema } from "@/lib/validations";

async function handlePOST(req: Request) {
  const body = await parseBody(req, registerSchema);
  if ("error" in body) return body.error;
  const { name, phone, password, email, role } = body.data;

  const rl = await rateLimit(`register-ip:${clientIp(req)}`, 10, 60 * 60 * 1000);
  if (!rl.ok) return apiError(429, `Too many sign-ups from your network. Try again in ${Math.ceil(rl.retryAfter / 60)} min.`);

  const existing = users.byPhone(phone);
  if (existing?.passwordHash) return apiError(409, "This mobile number is already registered. Please log in.");
  if (existing && isDemoMode() && DEMO_PHONES.includes(phone)) {
    return apiError(409, "This is a demo account. Log in with password demo1234.");
  }

  const passwordHash = await hashPassword(password);
  const finalRole = isAdminPhone(phone) ? "admin" : role;
  const data = { name, email: email || null, role: finalRole, passwordHash } as const;
  // An existing account without a password (e.g. sample data) is claimed by the first sign-up.
  const user = existing ? users.update(existing.id, data)! : users.create(phone, data);
  return withSession(user, { user: publicUser(user) });
}

export const POST = withDb(handlePOST);
