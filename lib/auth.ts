import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { randomBytes, scrypt as scryptCb, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { users } from "./db";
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
  return users.restore({ id: s.id, phoneVerified: false, avatarUrl: null, passwordHash: null, ...s.claims });
}

/** JSON response that also refreshes the session cookie (after login or profile/plan changes). */
export async function withSession<T>(user: User, body: T) {
  const res = NextResponse.json(body);
  setSessionCookie(res, await signSession(user));
  return res;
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

// ───────────── Passwords (scrypt) ─────────────
const scrypt = promisify(scryptCb) as (pw: string, salt: Buffer, len: number) => Promise<Buffer>;

export async function hashPassword(password: string) {
  const salt = randomBytes(16);
  const hash = await scrypt(password, salt, 32);
  return `scrypt$${salt.toString("base64url")}$${hash.toString("base64url")}`;
}

export async function verifyPassword(password: string, stored: string | null | undefined) {
  const [algo, salt, hash] = (stored ?? "").split("$");
  if (algo !== "scrypt" || !salt || !hash) {
    await scrypt(password, randomBytes(16), 32); // similar timing for unknown accounts
    return false;
  }
  const expected = Buffer.from(hash, "base64url");
  const actual = await scrypt(password, Buffer.from(salt, "base64url"), expected.length);
  return timingSafeEqual(actual, expected);
}

/** Demo mode (local dev, or FLATFINDER_DEMO=1): the sample accounts can log in with DEMO_PASSWORD. */
export const DEMO_PASSWORD = "demo1234";
export const DEMO_PHONES = ["9876543210", "9123456789", "9000000000"];
export function isDemoMode() {
  return process.env.NODE_ENV !== "production" || process.env.FLATFINDER_DEMO === "1";
}

/** Phones that get the admin role: ADMIN_PHONES (comma separated), plus the demo admin in demo mode. */
export function isAdminPhone(phone: string) {
  const list = (process.env.ADMIN_PHONES ?? "").split(",").map((x) => x.replace(/\D/g, "").slice(-10)).filter(Boolean);
  return list.includes(phone) || (isDemoMode() && phone === "9000000000");
}

export function publicUser(u: User) {
  return { id: u.id, phone: u.phone, name: u.name, email: u.email, role: u.role, subscriptionPlan: u.subscriptionPlan };
}
export type PublicUser = ReturnType<typeof publicUser>;
