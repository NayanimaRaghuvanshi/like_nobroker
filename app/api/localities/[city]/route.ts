import { json, withDb } from "@/lib/api";
import { localities } from "@/lib/db";

async function handleGET(_: Request, { params }: { params: Promise<{ city: string }> }) {
  const { city } = await params;
  return json({ items: localities.byCity(city).map((l) => ({ ...l, ...localities.stats(city, l.slug) })) });
}

export const GET = withDb(handleGET);
