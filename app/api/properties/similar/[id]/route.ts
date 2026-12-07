import { json, withDb } from "@/lib/api";
import { properties } from "@/lib/db";

async function handleGET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  return json({ items: properties.similar((await params).id) });
}

export const GET = withDb(handleGET);
