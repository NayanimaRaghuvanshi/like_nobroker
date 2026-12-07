import "server-only";
import { SignJWT, jwtVerify } from "jose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { users } from "./db";
import type { User } from "./types";

export const SESSION_COOKIE = "ff_session";
const SESSION_DAYS = 30;

function secret() {
  const s = process.env.JWT_SECRET;
  if (!s && process.env.NODE_ENV === "production" && process.env.FLATFINDER_DEMO !== "1") {
    throw new Error("JWT_SECRET must be set in production");
  }
  return new TextEncoder().encode(s ?? "flatfinder-dev-secret-do-not-use-in-production");
}

export async function signSession(userId: string) {
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime(`${SESSION_DAYS}d`)
    .sign(secret());
}

export async function verifySession(token: string | undefined) {
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

/** Current user for server components and route handlers. */
export async function getCurrentUser(): Promise<User | null> {
  const jar = await cookies();
  const id = await verifySession(jar.get(SESSION_COOKIE)?.value);
  return id ? users.byId(id) : null;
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

/** Whether the OTP is echoed back to the client (no SMS provider configured). */
/** Without an SMS provider the OTP is returned to the client and shown on screen (demo mode). */
export const OTP_DEV_MODE = !(process.env.MSG91_AUTH_KEY && process.env.MSG91_OTP_TEMPLATE_ID);

export function publicUser(u: User) {
  return { id: u.id, phone: u.phone, name: u.name, email: u.email, role: u.role, subscriptionPlan: u.subscriptionPlan };
}
export type PublicUser = ReturnType<typeof publicUser>;
