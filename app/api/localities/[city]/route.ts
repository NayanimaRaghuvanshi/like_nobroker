import { json } from "@/lib/api";
import { localities } from "@/lib/db";

export async function GET(_: Request, { params }: { params: Promise<{ city: string }> }) {
  const { city } = await params;
  return json({ items: localities.byCity(city).map((l) => ({ ...l, ...localities.stats(city, l.slug) })) });
}
