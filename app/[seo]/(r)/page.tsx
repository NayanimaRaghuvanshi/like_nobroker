/**
 * Programmatic SEO pages: /2bhk-flats-for-rent-in-koramangala-bangalore
 * One page per city × locality × BHK, pre-rendered and revalidated hourly (ISR).
 */
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SearchPage, SeoContent, searchMetadata } from "@/components/search/SearchPage";
import { CITIES, LOCALITY_SEED } from "@/lib/data/geo";
import { parseSeoSlug as parse } from "@/lib/seo";
import { slugify } from "@/lib/utils";

export const revalidate = 3600;
export const dynamicParams = true;

export function generateStaticParams() {
  // Pre-render the most-searched combinations; the rest render on demand.
  return CITIES.flatMap((c) => LOCALITY_SEED[c.slug].slice(0, 4).flatMap(([n]) => ["1bhk", "2bhk", "3bhk"].map((b) => ({ seo: `${b}-flats-for-rent-in-${slugify(n)}-${c.slug}` }))));
}

type Props = { params: Promise<{ seo: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { seo } = await params;
  const p = parse(seo);
  if (!p) return {};
  return searchMetadata(p.city, p.locality, {}, p.bhk, `/${seo}`);
}

export default async function Page({ params }: Props) {
  const { seo } = await params;
  const p = parse(seo);
  if (!p) notFound();
  return (
    <>
      <SearchPage citySlug={p.city} localitySlug={p.locality} searchParams={{}} bhk={p.bhk} basePath={`/${seo}`} />
      <SeoContent citySlug={p.city} localitySlug={p.locality} bhk={p.bhk} />
    </>
  );
}
