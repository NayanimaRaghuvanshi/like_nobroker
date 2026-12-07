import { apiError, json, parseBody } from "@/lib/api";
import { OTP_DEV_MODE, generateOtp } from "@/lib/auth";
import { otps } from "@/lib/db";
import { sendOtpSms } from "@/lib/sms";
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
  if (!OTP_DEV_MODE) {
    const sent = await sendOtpSms(phone, code);
    if (!sent.ok) {
      console.error("[otp] SMS send failed:", sent.error);
      return apiError(502, "Couldn't send the OTP right now. Please try again in a minute.");
    }
  } else {
    console.info(`[otp] dev mode — OTP for ${phone}: ${code}`);
  }
  return json({ ok: true, resendIn: 30, ...(OTP_DEV_MODE ? { devOtp: code } : {}) });
}
