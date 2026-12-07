import { apiError, json } from "@/lib/api";
import { localities } from "@/lib/db";

export async function GET(_: Request, { params }: { params: Promise<{ city: string; slug: string }> }) {
  const { city, slug } = await params;
  const l = localities.get(city, slug);
  if (!l) return apiError(404, "Locality not found");
  return json({ locality: l, stats: localities.stats(city, slug) });
}
