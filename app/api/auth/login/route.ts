import { apiError, json, parseBody, withDb } from "@/lib/api";
import { DEMO_PASSWORD, DEMO_PHONES, isAdminPhone, isDemoMode, publicUser, verifyPassword, withSession } from "@/lib/auth";
import { clientIp } from "@/lib/client-ip";
import { users } from "@/lib/db";
import { rateLimit } from "@/lib/redis";
import { loginSchema } from "@/lib/validations";

const WRONG = "Incorrect mobile number or password.";

async function handlePOST(req: Request) {
  const body = await parseBody(req, loginSchema);
  if ("error" in body) return body.error;
  const { phone, password } = body.data;

  const [byPhone, byIp] = await Promise.all([
    rateLimit(`login:${phone}`, 10, 15 * 60 * 1000),
    rateLimit(`login-ip:${clientIp(req)}`, 30, 15 * 60 * 1000),
  ]);
  if (!byPhone.ok || !byIp.ok) {
    return apiError(429, `Too many login attempts. Try again in ${Math.ceil(Math.max(byPhone.retryAfter, byIp.retryAfter) / 60)} min.`);
  }

  let user = users.byPhone(phone);
  const demoLogin = !!user && !user.passwordHash && isDemoMode() && DEMO_PHONES.includes(phone) && password === DEMO_PASSWORD;
  const ok = demoLogin || (await verifyPassword(password, user?.passwordHash));
  if (!user || !ok) {
    if (user && !user.passwordHash && !DEMO_PHONES.includes(phone)) {
      return apiError(401, "This number has no password yet. Use Sign up to set one.");
    }
    return apiError(401, WRONG);
  }

  // Admin role follows ADMIN_PHONES (and the demo admin only in demo mode).
  const admin = isAdminPhone(phone);
  if (admin && user.role !== "admin") user = users.update(user.id, { role: "admin" })!;
  else if (!admin && user.role === "admin") user = users.update(user.id, { role: "seeker" })!;

  return withSession(user, { user: publicUser(user) });
}

export const POST = withDb(handlePOST);

/** Lets the login popup know whether to show the demo-account hint. */
async function handleGET() {
  return json({ demo: isDemoMode() });
}

export const GET = withDb(handleGET);
