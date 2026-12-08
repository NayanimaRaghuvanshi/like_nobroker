import { randomInt } from "node:crypto";
import { apiError, json, requireAdmin, withDb } from "@/lib/api";
import { hashPassword } from "@/lib/auth";
import { users } from "@/lib/db";

const ALPHABET = "abcdefghjkmnpqrstuvwxyz23456789";

/** Admin: set a temporary password for a user who forgot theirs, and return it once. */
async function handlePOST(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await requireAdmin();
  if ("error" in auth) return auth.error;
  const { id } = await params;
  const user = users.byId(id);
  if (!user) return apiError(404, "User not found");
  const temp = Array.from({ length: 10 }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
  users.update(user.id, { passwordHash: await hashPassword(temp) });
  return json({ ok: true, temporaryPassword: temp });
}

export const POST = withDb(handlePOST);
