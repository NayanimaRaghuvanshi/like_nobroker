/** Best-effort client IP for rate limiting (Vercel and most proxies set x-forwarded-for). */
export function clientIp(req: Request) {
  return req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || req.headers.get("x-real-ip") || "unknown";
}
