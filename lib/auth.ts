import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { createHmac, timingSafeEqual } from "node:crypto";
import { users } from "./db";
import { kv } from "./kv";
import type { User } from "./types";

export const SESSION_COOKIE = "ff_session";
const SESSION_DAYS = 30;

export class ConfigError extends Error {}

function secretString() {
  const s = process.env.JWT_SECRET?.trim();
  if (s) return s;
  if (process.env.NODE_ENV === "production" && process.env.FLATFINDER_DEMO !== "1") {
    throw new ConfigError("JWT_SECRET is not set. Add it in your hosting provider's environment variables.");
  }
  return "flatfinder-dev-secret-do-not-use-in-production";
}
const secret = () => new TextEncoder().encode(secretString());

type SessionClaims = Pick<User, "phone" | "name" | "email" | "role" | "subscriptionPlan" | "createdAt">;

/** The session carries the user's basics so any server instance can recognise them. */
export async function signSession(user: User) {
  const claims: SessionClaims = {
    phone: user.phone, name: user.name, email: user.email, role: user.role,
    subscriptionPlan: user.subscriptionPlan, createdAt: user.createdAt,
  };
  return new SignJWT({ u: claims })
    .setSubject(user.id)
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secret());
}

export async function verifySession(token: string | undefined): Promise<{ id: string; claims: SessionClaims | null } | null> {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    if (typeof payload.sub !== "string") return null;
    return { id: payload.sub, claims: (payload.u as SessionClaims | undefined) ?? null };
  } catch (e) {
    if (e instanceof ConfigError) throw e;
    return null;
  }
}

/** Current user for server components and route handlers. */
export async function getCurrentUser(): Promise<User | null> {
  const jar = await cookies();
  const s = await verifySession(jar.get(SESSION_COOKIE)?.value);
  if (!s) return null;
  const u = users.byId(s.id);
  if (u) return u;
  // Signed up on another instance and shared storage isn't configured / not yet synced.
  if (!s.claims) return null;
  return users.restore({ id: s.id, phoneVerified: true, avatarUrl: null, ...s.claims });
}

/** JSON response that also refreshes the session cookie (after login or profile/plan changes). */
export async function withSession<T>(user: User, body: T) {
  const res = NextResponse.json(body);
  setSessionCookie(res, await signSession(user));
  return res;
}

// ───────────── OTP (stateless: a signed, httpOnly cookie holds a keyed hash of the code) ─────────────
const OTP_COOKIE = "ff_otp";
const OTP_TTL_S = 5 * 60;
const MAX_OTP_ATTEMPTS = 5;
const localAttempts = new Map<string, { n: number; exp: number }>();

function otpHash(phone: string, code: string) {
  return createHmac("sha256", secretString()).update(`otp:${phone}:${code}`).digest("base64url");
}

async function bumpAttempts(jti: string, by = 1): Promise<number> {
  if (kv) {
    const [n] = (await kv.pipeline([["INCRBY", `ff:otp:${jti}`, by], ["EXPIRE", `ff:otp:${jti}`, OTP_TTL_S]])) as number[];
    return n;
  }
  const now = Date.now();
  for (const [k, v] of localAttempts) if (v.exp < now) localAttempts.delete(k);
  const rec = localAttempts.get(jti) ?? { n: 0, exp: now + OTP_TTL_S * 1000 };
  rec.n += by;
  localAttempts.set(jti, rec);
  return rec.n;
}

export async function setOtpCookie(res: NextResponse, phone: string, code: string) {
  const token = await new SignJWT({ ph: phone, h: otpHash(phone, code) })
    .setProtectedHeader({ alg: "HS256" })
    .setJti(crypto.randomUUID())
    .setExpirationTime(`${OTP_TTL_S}s`)
    .sign(secret());
  res.cookies.set(OTP_COOKIE, token, {
    httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/api/auth", maxAge: OTP_TTL_S,
  });
}

export function clearOtpCookie(res: NextResponse) {
  res.cookies.set(OTP_COOKIE, "", { path: "/api/auth", maxAge: 0 });
}

export async function checkOtp(phone: string, code: string): Promise<"ok" | "expired" | "invalid" | "locked"> {
  const jar = await cookies();
  const token = jar.get(OTP_COOKIE)?.value;
  if (!token) return "expired";
  let payload: { ph?: string; h?: string; jti?: string };
  try {
    ({ payload } = await jwtVerify(token, secret()));
  } catch (e) {
    if (e instanceof ConfigError) throw e;
    return "expired";
  }
  if (payload.ph !== phone || !payload.h || !payload.jti) return "expired";
  const attempts = await bumpAttempts(payload.jti);
  if (attempts > MAX_OTP_ATTEMPTS) return "locked";
  const a = Buffer.from(otpHash(phone, code));
  const b = Buffer.from(payload.h);
  if (a.length !== b.length || !timingSafeEqual(a, b)) return "invalid";
  await bumpAttempts(payload.jti, 100); // single use
  return "ok";
}

export function setSessionCookie(res: NextResponse, token: string) {
  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: SESSION_DAYS * 86400,
  });
}

export function clearSessionCookie(res: NextResponse) {
  res.cookies.set(SESSION_COOKIE, "", { path: "/", maxAge: 0 });
}

export function generateOtp() {
  const buf = new Uint32Array(1);
  crypto.getRandomValues(buf);
  return String(100000 + (buf[0] % 900000));
}


export function publicUser(u: User) {
  return { id: u.id, phone: u.phone, name: u.name, email: u.email, role: u.role, subscriptionPlan: u.subscriptionPlan };
}
export type PublicUser = ReturnType<typeof publicUser>;
