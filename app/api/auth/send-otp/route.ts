import { apiError, json, parseBody } from "@/lib/api";
import { OTP_DEV_MODE, generateOtp } from "@/lib/auth";
import { otps } from "@/lib/db";
import { rateLimit } from "@/lib/redis";
import { sendOtpSchema } from "@/lib/validations";

export async function POST(req: Request) {
  const body = await parseBody(req, sendOtpSchema);
  if ("error" in body) return body.error;
  const { phone } = body.data;
  const rl = rateLimit(`otp:${phone}`, 5, 15 * 60 * 1000);
  if (!rl.ok) return apiError(429, `Too many OTP requests. Try again in ${rl.retryAfter}s.`);
  const code = generateOtp();
  otps.set(phone, code);
  // Production: send via MSG91 / Twilio here.
  return json({ ok: true, resendIn: 30, ...(OTP_DEV_MODE ? { devOtp: code } : {}) });
}
