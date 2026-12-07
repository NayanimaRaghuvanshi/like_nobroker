import { apiError, json, parseBody, withDb } from "@/lib/api";
import { generateOtp, setOtpCookie } from "@/lib/auth";
import { rateLimit } from "@/lib/redis";
import { isDemoLogin, sendOtpSms, smsProvider } from "@/lib/sms";
import { sendOtpSchema } from "@/lib/validations";

/** Lets the login modal know whether to show the demo-account hint. */
async function handleGET() {
  return json({ demo: isDemoLogin() });
}

/** With no SMS provider, the OTP is shown on screen — but only in development or FLATFINDER_DEMO=1. */
const SCREEN_OTP_ALLOWED = process.env.NODE_ENV !== "production" || process.env.FLATFINDER_DEMO === "1";

async function handlePOST(req: Request) {
  const body = await parseBody(req, sendOtpSchema);
  if ("error" in body) return body.error;
  const { phone } = body.data;
  const rl = await rateLimit(`otp:${phone}`, 5, 15 * 60 * 1000);
  if (!rl.ok) return apiError(429, `Too many OTP requests. Try again in ${rl.retryAfter}s.`);

  const code = generateOtp();
  let devOtp: string | undefined;
  if (smsProvider()) {
    const sent = await sendOtpSms(phone, code);
    if (!sent.ok) return apiError(502, "Couldn't send the OTP SMS right now. Please try again in a minute.");
  } else if (SCREEN_OTP_ALLOWED) {
    console.info(`[otp] demo mode (no SMS provider) — OTP for ${phone}: ${code}`);
    devOtp = code;
  } else {
    console.error("[otp] No SMS provider configured — set FAST2SMS_API_KEY, TWOFACTOR_API_KEY, MSG91_* or TWILIO_* (see README)");
    return apiError(503, "OTP login isn't set up yet: the site has no SMS provider configured.");
  }
  const res = json({ ok: true, resendIn: 30, ...(devOtp ? { devOtp } : {}) });
  await setOtpCookie(res, phone, code);
  return res;
}

export const GET = withDb(handleGET);
export const POST = withDb(handlePOST);
