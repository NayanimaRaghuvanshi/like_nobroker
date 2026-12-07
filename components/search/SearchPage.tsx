import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SearchResults } from "./SearchResults";
import { cities, localities, properties, syncDb } from "@/lib/db";
import { headingFor, parseSearchParams } from "@/lib/search";
import { SITE_URL } from "@/lib/constants";
import type { BHK } from "@/lib/types";
import { formatINR } from "@/lib/utils";

type SP = Record<string, string | string[] | undefined>;

export function resolveSearch(citySlug?: string, localitySlug?: string, sp: SP = {}, bhk?: BHK) {
  const city = citySlug ? cities.get(citySlug) : undefined;
  if (citySlug && !city) notFound();
  const loc = city && localitySlug ? localities.get(city.slug, localitySlug) : null;
  if (localitySlug && !loc) notFound();
  const params = parseSearchParams(sp);
  if (bhk) params.bhk = [bhk];
  return { city, loc, params };
}

export function searchMetadata(citySlug?: string, localitySlug?: string, sp: SP = {}, bhk?: BHK, canonicalPath?: string): Metadata {
  const { city, loc, params } = resolveSearch(citySlug, localitySlug, sp, bhk);
  const heading = headingFor(params, city?.name, loc?.name);
  const title = `${heading}${loc && city ? `, ${city.name}` : ""} | FlatFinder`;
  const total = properties.search({ ...params, city: city?.slug, locality: loc?.slug, perPage: 1 }).total;
  const description = `Browse ${total}+ verified ${heading.toLowerCase()}${loc && city ? `, ${city.name}` : ""}. Zero brokerage, real photos and direct owner contact on FlatFinder.`;
  const path = canonicalPath ?? `/flats-for-rent${city ? `/${city.slug}` : ""}${loc ? `/${loc.slug}` : ""}`;
  return {
    title: { absolute: title },
    description,
    // Filter params never change the canonical URL — avoids duplicate content.
    alternates: { canonical: `${SITE_URL}${path}` },
    openGraph: { title, description, images: [loc?.coverImage ?? city?.image ?? `${SITE_URL}/og.png`] },
  };
}

export async function SearchPage({ citySlug, localitySlug, searchParams, bhk, basePath }: {
  citySlug?: string; localitySlug?: string; searchParams: SP; bhk?: BHK; basePath?: string;
}) {
  await syncDb();
  const { city, loc, params } = resolveSearch(citySlug, localitySlug, searchParams, bhk);
  const initial = properties.search({ ...params, city: city?.slug, locality: loc?.slug, perPage: 20 });
  const nearby = city && loc ? localities.nearby(city.slug, loc.slug) : city ? localities.byCity(city.slug).slice(0, 4) : [];
  const center = loc ?? city ?? { lat: 20.5937, lng: 78.9629 };
  const path = basePath ?? `/flats-for-rent${city ? `/${city.slug}` : ""}${loc ? `/${loc.slug}` : ""}`;
  return (
    <SearchResults
      key={JSON.stringify(searchParams)}
      initial={initial}
      initialParams={params}
      city={city?.slug}
      cityName={city?.name}
      locality={loc?.slug}
      localityName={loc?.name}
      center={{ lat: center.lat, lng: center.lng }}
      nearbyLocalities={nearby.map((l) => ({ slug: l.slug, name: l.name }))}
      basePath={path}
    />
  );
}

/** Intro copy + FAQs for programmatic SEO pages. */
export function SeoContent({ citySlug, localitySlug, bhk }: { citySlug: string; localitySlug: string; bhk?: BHK }) {
  const city = cities.get(citySlug)!;
  const loc = localities.get(citySlug, localitySlug)!;
  const res = properties.search({ city: citySlug, locality: localitySlug, bhk: bhk ? [bhk] : undefined, perPage: 50 });
  const rents = res.items.map((p) => p.monthlyRent);
  const lo = rents.length ? Math.min(...rents) : loc.avgRent1bhk;
  const hi = rents.length ? Math.max(...rents) : loc.avgRent3bhk;
  const faqs = [
    [`What is the average rent in ${loc.name}?`, `A 1 BHK in ${loc.name} averages ${formatINR(loc.avgRent1bhk)}/month, a 2 BHK ${formatINR(loc.avgRent2bhk)} and a 3 BHK ${formatINR(loc.avgRent3bhk)}.`],
    [`Do I have to pay brokerage on FlatFinder?`, `No. Every listing in ${loc.name} is posted directly by the owner, so you pay zero brokerage.`],
    [`How is ${loc.name} for families?`, `${loc.name} has ${loc.amenityCounts.schools}+ schools, ${loc.amenityCounts.hospitals}+ hospitals and ${loc.amenityCounts.parks}+ parks nearby, with a safety score of ${loc.safetyScore}/5.`],
  ];
  const jsonLd = { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: faqs.map(([q, a]) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) };
  return (
    <section className="container-ff pb-16">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="rounded-xl border border-border bg-surface p-6">
        <h2 className="text-xl lg:text-2xl">{bhk ? `${bhk.replace("BHK", " BHK")} ` : ""}Flats in {loc.name}, {city.name}</h2>
        <p className="mt-2 text-text-secondary">
          {res.total} listings available with rents from {formatINR(lo)} to {formatINR(hi)}. {loc.description.split("\n")[0]}
        </p>
        <h3 className="mt-6 text-lg lg:text-lg">Frequently asked questions</h3>
        <dl className="mt-2 divide-y divide-border">
          {faqs.map(([q, a]) => (
            <div key={q} className="py-3"><dt className="font-medium">{q}</dt><dd className="mt-1 text-sm text-text-secondary">{a}</dd></div>
          ))}
        </dl>
        <div className="mt-6 flex flex-wrap gap-2">
          {(["1BHK", "2BHK", "3BHK"] as const).map((b) => (
            <a key={b} href={`/${b.toLowerCase()}-flats-for-rent-in-${loc.slug}-${city.slug}`} className="chip">{b.replace("BHK", " BHK")} in {loc.name}</a>
          ))}
          <a href={`/locality/${city.slug}/${loc.slug}`} className="chip">{loc.name} Locality Guide</a>
        </div>
      </div>
    </section>
  );
}
