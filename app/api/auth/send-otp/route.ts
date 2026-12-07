import { apiError, json, parseBody } from "@/lib/api";
import { generateOtp } from "@/lib/auth";
import { otps } from "@/lib/db";
import { rateLimit } from "@/lib/redis";
import { sendOtpSms, smsProvider } from "@/lib/sms";
import { sendOtpSchema } from "@/lib/validations";

/** With no SMS provider, the OTP is shown on screen — but only in development or FLATFINDER_DEMO=1. */
const SCREEN_OTP_ALLOWED = process.env.NODE_ENV !== "production" || process.env.FLATFINDER_DEMO === "1";

export async function POST(req: Request) {
  const body = await parseBody(req, sendOtpSchema);
  if ("error" in body) return body.error;
  const { phone } = body.data;
  const rl = rateLimit(`otp:${phone}`, 5, 15 * 60 * 1000);
  if (!rl.ok) return apiError(429, `Too many OTP requests. Try again in ${rl.retryAfter}s.`);

  const code = generateOtp();
  if (smsProvider()) {
    const sent = await sendOtpSms(phone, code);
    if (!sent.ok) return apiError(502, "Couldn't send the OTP SMS right now. Please try again in a minute.");
    otps.set(phone, code);
    return json({ ok: true, resendIn: 30 });
  }
  if (!SCREEN_OTP_ALLOWED) {
    console.error("[otp] No SMS provider configured — set FAST2SMS_API_KEY, TWOFACTOR_API_KEY, MSG91_* or TWILIO_* (see .env.example)");
    return apiError(503, "Login by OTP is temporarily unavailable.");
  }
  otps.set(phone, code);
  console.info(`[otp] demo mode (no SMS provider) — OTP for ${phone}: ${code}`);
  return json({ ok: true, resendIn: 30, devOtp: code });
}
