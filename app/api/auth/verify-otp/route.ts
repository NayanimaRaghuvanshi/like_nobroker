import { apiError, parseBody, withDb } from "@/lib/api";
import { checkOtp, clearOtpCookie, publicUser, withSession } from "@/lib/auth";
import { users } from "@/lib/db";
import { isAdminPhone } from "@/lib/sms";
import { verifyOtpSchema } from "@/lib/validations";

async function handlePOST(req: Request) {
  const body = await parseBody(req, verifyOtpSchema);
  if ("error" in body) return body.error;
  const { phone, otp } = body.data;
  const result = await checkOtp(phone, otp);
  if (result === "expired") return apiError(400, "OTP expired. Please request a new one.");
  if (result === "locked") return apiError(429, "Too many wrong attempts. Request a new OTP.");
  if (result === "invalid") return apiError(400, "Incorrect OTP. Please try again.");

  let user = users.byPhone(phone);
  const isNew = !user || !user.name;
  user ??= users.create(phone);
  // Admin role follows ADMIN_PHONES (and the demo admin only in demo mode).
  const admin = isAdminPhone(phone);
  if (admin && user.role !== "admin") user = users.update(user.id, { role: "admin" })!;
  else if (!admin && user.role === "admin") user = users.update(user.id, { role: "seeker" })!;
  const res = await withSession(user, { user: publicUser(user), isNew });
  clearOtpCookie(res);
  return res;
}

export const POST = withDb(handlePOST);
