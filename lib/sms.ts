import "server-only";

/**
 * Sends an OTP by SMS through MSG91's OTP API (https://docs.msg91.com).
 * Requires MSG91_AUTH_KEY and MSG91_OTP_TEMPLATE_ID (a DLT-approved template containing ##OTP##).
 */
export async function sendOtpSms(phone: string, otp: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const authKey = process.env.MSG91_AUTH_KEY;
  const templateId = process.env.MSG91_OTP_TEMPLATE_ID;
  if (!authKey || !templateId) return { ok: false, error: "SMS provider is not configured" };
  try {
    const url = new URL("https://control.msg91.com/api/v5/otp");
    url.searchParams.set("template_id", templateId);
    url.searchParams.set("mobile", `91${phone}`);
    url.searchParams.set("otp", otp);
    const res = await fetch(url, {
      method: "POST",
      headers: { authkey: authKey, "content-type": "application/json" },
      body: "{}",
      signal: AbortSignal.timeout(10_000),
    });
    const data = (await res.json().catch(() => ({}))) as { type?: string; message?: string };
    if (!res.ok || data.type === "error") return { ok: false, error: data.message ?? `MSG91 returned ${res.status}` };
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : "SMS request failed" };
  }
}
