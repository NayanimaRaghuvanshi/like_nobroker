import { withDb } from "@/lib/api";
import { NextResponse } from "next/server";
import { clearSessionCookie } from "@/lib/auth";

async function handlePOST() {
  const res = NextResponse.json({ ok: true });
  clearSessionCookie(res);
  return res;
}

export const POST = withDb(handlePOST);
