import { CITIES, LOCALITY_SEED } from "./data/geo";
import type { BHK } from "./types";
import { slugify } from "./utils";

const BHK_SLUGS: Record<string, BHK> = { "1rk": "1RK", "1bhk": "1BHK", "2bhk": "2BHK", "3bhk": "3BHK", "4bhk": "4BHK" };

/** Parses `/2bhk-flats-for-rent-in-koramangala-bangalore`; null if not a valid combination. */
export function parseSeoSlug(seo: string) {
  const m = seo.match(/^(1rk|1bhk|2bhk|3bhk|4bhk)-flats-for-rent-in-(.+)$/);
  if (!m) return null;
  const rest = m[2];
  const city = CITIES.find((c) => rest.endsWith(`-${c.slug}`));
  if (!city) return null;
  const locality = rest.slice(0, -(city.slug.length + 1));
  if (!LOCALITY_SEED[city.slug].some(([n]) => slugify(n) === locality)) return null;
  return { bhk: BHK_SLUGS[m[1]], city: city.slug, locality };
}
