import { json } from "@/lib/api";
import { properties } from "@/lib/db";

export async function GET(_: Request, { params }: { params: Promise<{ id: string }> }) {
  return json({ items: properties.similar((await params).id) });
}
