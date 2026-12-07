import { NextResponse } from "next/server";
import { apiError, parseBody } from "@/lib/api";
import { publicUser, setSessionCookie, signSession } from "@/lib/auth";
import { otps, users } from "@/lib/db";
import { verifyOtpSchema } from "@/lib/validations";

export async function POST(req: Request) {
  const body = await parseBody(req, verifyOtpSchema);
  if ("error" in body) return body.error;
  const { phone, otp } = body.data;
  const result = otps.verify(phone, otp);
  if (result === "expired") return apiError(400, "OTP expired. Please request a new one.");
  if (result === "locked") return apiError(429, "Too many wrong attempts. Request a new OTP.");
  if (result === "invalid") return apiError(400, "Incorrect OTP. Please try again.");

  let user = users.byPhone(phone);
  const isNew = !user || !user.name;
  user ??= users.create(phone);
  const res = NextResponse.json({ user: publicUser(user), isNew });
  setSessionCookie(res, await signSession(user.id));
  return res;
}
