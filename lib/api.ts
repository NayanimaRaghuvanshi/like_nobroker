import "server-only";
import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { ConfigError, getCurrentUser } from "./auth";
import { syncDb } from "./db";
import type { User } from "./types";

export const json = <T,>(data: T, init?: number | ResponseInit) =>
  NextResponse.json(data, typeof init === "number" ? { status: init } : init);

export const apiError = (status: number, error: string, details?: unknown) =>
  NextResponse.json({ error, ...(details ? { details } : {}) }, { status });

export async function parseBody<T>(req: Request, schema: ZodType<T>): Promise<{ data: T } | { error: NextResponse }> {
  let raw: unknown;
  try {
    raw = await req.json();
  } catch {
    return { error: apiError(400, "Invalid JSON body") };
  }
  const parsed = schema.safeParse(raw);
  if (!parsed.success) return { error: apiError(422, "Validation failed", parsed.error.issues) };
  return { data: parsed.data };
}

export async function requireUser(): Promise<{ user: User } | { error: NextResponse }> {
  const user = await getCurrentUser();
  if (!user) return { error: apiError(401, "Login required") };
  return { user };
}

export async function requireAdmin(): Promise<{ user: User } | { error: NextResponse }> {
  const r = await requireUser();
  if ("error" in r) return r;
  if (r.user.role !== "admin") return { error: apiError(403, "Admin only") };
  return r;
}

/**
 * Wraps a route handler so it reads up-to-date shared data and persists what it changed
 * before responding (see syncDb in lib/db.ts). Also turns missing configuration into a clear 503.
 */
export function withDb<A extends [Request, ...unknown[]]>(handler: (...args: A) => Response | Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      await syncDb();
    } catch {
      return apiError(503, "Storage is temporarily unavailable. Please try again in a moment.");
    }
    let res: Response;
    try {
      res = await handler(...args);
    } catch (e) {
      if (e instanceof ConfigError) {
        console.error("[config]", e.message);
        return apiError(503, e.message);
      }
      throw e;
    }
    try {
      await syncDb();
    } catch {
      if (args[0].method !== "GET") return apiError(503, "Your change couldn't be saved. Please try again.");
    }
    return res;
  };
}
