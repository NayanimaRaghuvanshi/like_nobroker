import "server-only";

/**
 * OTP delivery by SMS. Configure ONE provider with environment variables:
 *
 *   Fast2SMS : FAST2SMS_API_KEY                                (fast2sms.com, India)
 *   2Factor  : TWOFACTOR_API_KEY  [+ TWOFACTOR_TEMPLATE name]  (2factor.in, India)
 *   MSG91    : MSG91_AUTH_KEY + MSG91_OTP_TEMPLATE_ID          (msg91.com, India, DLT template)
 *   Twilio   : TWILIO_ACCOUNT_SID + TWILIO_AUTH_TOKEN + TWILIO_FROM_NUMBER (twilio.com)
 *
 * Set SMS_PROVIDER to force one when several are configured.
 */
type Result = { ok: true } | { ok: false; error: string };
type Provider = { name: string; configured: () => boolean; send: (phone: string, otp: string) => Promise<Result> };

const env = (k: string) => process.env[k]?.trim() || undefined;

async function call(url: string | URL, init: RequestInit, isError: (status: number, body: Record<string, unknown>) => string | null): Promise<Result> {
  try {
    const res = await fetch(url, { ...init, signal: AbortSignal.timeout(10_000) });
    const body = (await res.json().catch(() => ({}))) as Record<string, unknown>;
    const err = isError(res.status, body);
    return err ? { ok: false, error: err } : { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "SMS request failed" };
  }
}

const PROVIDERS: Provider[] = [
  {
    name: "fast2sms",
    configured: () => !!env("FAST2SMS_API_KEY"),
    // https://docs.fast2sms.com — OTP route: "Your OTP is <otp>"
    send: (phone, otp) =>
      call("https://www.fast2sms.com/dev/bulkV2", {
        method: "POST",
        headers: { authorization: env("FAST2SMS_API_KEY")!, "content-type": "application/json" },
        body: JSON.stringify({ route: "otp", variables_values: otp, numbers: phone, flash: "0" }),
      }, (s, b) => (s >= 400 || b.return === false ? String(b.message ?? `Fast2SMS returned ${s}`) : null)),
  },
  {
    name: "2factor",
    configured: () => !!env("TWOFACTOR_API_KEY"),
    // https://2factor.in/API/V1/{key}/SMS/{phone}/{otp}[/{template}]
    send: (phone, otp) => {
      const tpl = env("TWOFACTOR_TEMPLATE");
      const url = `https://2factor.in/API/V1/${encodeURIComponent(env("TWOFACTOR_API_KEY")!)}/SMS/+91${phone}/${otp}${tpl ? `/${encodeURIComponent(tpl)}` : ""}`;
      return call(url, { method: "GET" }, (s, b) => (s >= 400 || b.Status !== "Success" ? String(b.Details ?? `2Factor returned ${s}`) : null));
    },
  },
  {
    name: "msg91",
    configured: () => !!(env("MSG91_AUTH_KEY") && env("MSG91_OTP_TEMPLATE_ID")),
    // https://docs.msg91.com — template must contain ##OTP##
    send: (phone, otp) => {
      const url = new URL("https://control.msg91.com/api/v5/otp");
      url.searchParams.set("template_id", env("MSG91_OTP_TEMPLATE_ID")!);
      url.searchParams.set("mobile", `91${phone}`);
      url.searchParams.set("otp", otp);
      return call(url, { method: "POST", headers: { authkey: env("MSG91_AUTH_KEY")!, "content-type": "application/json" }, body: "{}" },
        (s, b) => (s >= 400 || b.type === "error" ? String(b.message ?? `MSG91 returned ${s}`) : null));
    },
  },
  {
    name: "twilio",
    configured: () => !!(env("TWILIO_ACCOUNT_SID") && env("TWILIO_AUTH_TOKEN") && env("TWILIO_FROM_NUMBER")),
    send: (phone, otp) => {
      const sid = env("TWILIO_ACCOUNT_SID")!;
      return call(`https://api.twilio.com/2010-04-01/Accounts/${sid}/Messages.json`, {
        method: "POST",
        headers: {
          authorization: `Basic ${Buffer.from(`${sid}:${env("TWILIO_AUTH_TOKEN")}`).toString("base64")}`,
          "content-type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          To: `+91${phone}`,
          From: env("TWILIO_FROM_NUMBER")!,
          Body: `${otp} is your FlatFinder OTP. It is valid for 5 minutes. Do not share it with anyone.`,
        }),
      }, (s, b) => (s >= 400 ? String(b.message ?? `Twilio returned ${s}`) : null));
    },
  },
];

export function smsProvider(): Provider | null {
  const forced = env("SMS_PROVIDER")?.toLowerCase();
  if (forced) return PROVIDERS.find((p) => p.name === forced && p.configured()) ?? null;
  return PROVIDERS.find((p) => p.configured()) ?? null;
}

export async function sendOtpSms(phone: string, otp: string): Promise<Result> {
  const p = smsProvider();
  if (!p) return { ok: false, error: "No SMS provider is configured" };
  const r = await p.send(phone, otp);
  if (!r.ok) console.error(`[otp] ${p.name} send failed:`, r.error);
  else console.info(`[otp] sent via ${p.name} to ******${phone.slice(-4)}`);
  return r;
}

/** Demo mode: no SMS provider, so the OTP is shown on screen and the demo accounts are advertised. */
export function isDemoLogin() {
  return !smsProvider() && (process.env.NODE_ENV !== "production" || process.env.FLATFINDER_DEMO === "1");
}

/** Phones that get the admin role: ADMIN_PHONES (comma separated), plus the demo admin in demo mode. */
export function isAdminPhone(phone: string) {
  const list = (process.env.ADMIN_PHONES ?? "").split(",").map((x) => x.replace(/\D/g, "").slice(-10)).filter(Boolean);
  return list.includes(phone) || (isDemoLogin() && phone === "9000000000");
}
