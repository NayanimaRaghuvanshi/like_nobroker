import "server-only";
import { NextResponse } from "next/server";
import type { ZodType } from "zod";
import { getCurrentUser } from "./auth";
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
