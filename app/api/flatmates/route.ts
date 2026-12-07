import { z } from "zod";
import { json, parseBody, requireUser, withDb } from "@/lib/api";
import { flatmates } from "@/lib/db";

const schema = z.object({
  kind: z.enum(["have_room", "need_room"]),
  name: z.string().trim().min(2).max(60),
  age: z.number().int().min(18).max(80),
  gender: z.enum(["male", "female"]),
  occupation: z.string().trim().min(2).max(60),
  city: z.string().min(1),
  locality: z.string().min(1),
  budgetMin: z.number().min(0),
  budgetMax: z.number().min(0),
  lifestyle: z.array(z.string()).max(8),
  roomRent: z.number().optional(),
  about: z.string().max(500),
});

async function handleGET(req: Request) {
  const city = new URL(req.url).searchParams.get("city") ?? "bangalore";
  return json({ items: flatmates.byCity(city) });
}

async function handlePOST(req: Request) {
  const auth = await requireUser();
  if ("error" in auth) return auth.error;
  const body = await parseBody(req, schema);
  if ("error" in body) return body.error;
  return json({ profile: flatmates.create({ ...body.data, photo: null }) }, 201);
}

export const GET = withDb(handleGET);
export const POST = withDb(handlePOST);
