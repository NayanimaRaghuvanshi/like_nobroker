import { apiError, json, withDb } from "@/lib/api";
import { localities } from "@/lib/db";

async function handleGET(_: Request, { params }: { params: Promise<{ city: string; slug: string }> }) {
  const { city, slug } = await params;
  const l = localities.get(city, slug);
  if (!l) return apiError(404, "Locality not found");
  return json({ locality: l, stats: localities.stats(city, slug) });
}

export const GET = withDb(handleGET);
