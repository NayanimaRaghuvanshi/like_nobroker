import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PropertyDetail, propertyTitle } from "@/components/property/PropertyDetail";
import { ContactCard, MobileContactBar } from "@/components/property/ContactCard";
import { SimilarProperties } from "@/components/property/SimilarProperties";
import { cities, localities, properties, users, syncDb } from "@/lib/db";
import { SITE_URL, bhkLabel, bhkRooms, furnishingLabel, propertyTypeLabel } from "@/lib/constants";
import { formatINR, idFromPropertyParam, propertyUrl, titleCase } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

async function load(params: Props["params"]) {
  await syncDb();
  const { slug } = await params;
  const p = properties.byId(idFromPropertyParam(slug));
  if (!p || p.status === "rejected") notFound();
  return { p, slug };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await syncDb();
  const { p } = await load(params);
  const city = cities.get(p.city);
  const title = `${bhkLabel(p.bhkType)} ${furnishingLabel(p.furnishing)} ${propertyTypeLabel(p.propertyType)} in ${titleCase(p.locality)} ${formatINR(p.monthlyRent)}`;
  const description = `${propertyTitle(p)}, ${city?.name}. ${p.builtUpArea} sq.ft, ${furnishingLabel(p.furnishing).toLowerCase()}, rent ${formatINR(p.monthlyRent)}/month. Zero brokerage — contact the owner directly on FlatFinder.`;
  return {
    title,
    description,
    alternates: { canonical: `${SITE_URL}${propertyUrl(p)}` },
    openGraph: { title: `${title} | FlatFinder`, description, images: [p.photos[0]?.url].filter(Boolean) as string[] },
  };
}

export default async function PropertyPage({ params }: Props) {
  await syncDb();
  const { p } = await load(params);
  properties.incrementViews(p.id);

  const city = cities.get(p.city)!;
  const loc = localities.get(p.city, p.locality);
  const owner = users.byId(p.ownerId);
  const ownerSummary = {
    name: owner?.name ?? "Property Owner",
    verified: !!owner?.phoneVerified,
    listings: properties.byOwner(p.ownerId).filter((x) => x.status === "active").length,
    responseTime: "< 2 hours",
  };
  const similar = properties.similar(p.id);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": p.propertyType === "apartment" ? "Apartment" : "SingleFamilyResidence",
    name: propertyTitle(p),
    description: p.description ?? undefined,
    image: p.photos.map((x) => x.url),
    url: `${SITE_URL}${propertyUrl(p)}`,
    floorSize: { "@type": "QuantitativeValue", value: p.builtUpArea, unitCode: "FTK" },
    numberOfRooms: bhkRooms(p.bhkType),
    address: { "@type": "PostalAddress", addressLocality: loc?.name ?? titleCase(p.locality), addressRegion: city.state, postalCode: p.pinCode, addressCountry: "IN" },
    geo: { "@type": "GeoCoordinates", latitude: +p.lat.toFixed(4), longitude: +p.lng.toFixed(4) },
    offers: { "@type": "Offer", price: p.monthlyRent, priceCurrency: "INR" },
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <div className="mx-auto max-w-7xl pb-24 md:px-6 md:pt-6 lg:px-8 xl:pb-16">
        <nav aria-label="Breadcrumb" className="hidden px-4 pb-4 text-xs text-text-secondary md:block md:px-0">
          <Link href="/" className="hover:text-primary">Home</Link> ›{" "}
          <Link href={`/flats-for-rent/${city.slug}`} className="hover:text-primary">Flats for Rent in {city.name}</Link> ›{" "}
          <Link href={`/flats-for-rent/${city.slug}/${p.locality}`} className="hover:text-primary">{loc?.name ?? titleCase(p.locality)}</Link> ›{" "}
          <span className="text-text-primary">{bhkLabel(p.bhkType)} {propertyTypeLabel(p.propertyType)}</span>
        </nav>
        {p.status !== "active" && (
          <div className="mx-4 mb-4 rounded-lg bg-warning-light px-4 py-3 text-sm text-warning md:mx-0">
            This listing is currently {p.status === "pending" ? "under review" : p.status} and not visible in search.
          </div>
        )}
        <div className="grid gap-8 xl:grid-cols-[1fr_380px]">
          <PropertyDetail
            p={p}
            nearby={loc?.nearby ?? []}
            header={
              <div className="mt-2 flex gap-4 text-xs">
                <Link href={`/locality/${city.slug}/${p.locality}`} className="font-medium text-primary hover:underline">{loc?.name} Locality Guide</Link>
                <a href={`mailto:support@flatfinder.in?subject=Report listing ${p.ref}`} className="text-text-secondary hover:text-error">Report listing</a>
              </div>
            }
          />
          <aside className="hidden xl:block">
            <div className="sticky top-24"><ContactCard p={p} owner={ownerSummary} /></div>
          </aside>
        </div>
        <div className="mt-12 px-4 md:px-0">
          <SimilarProperties items={similar} moreHref={`/flats-for-rent/${city.slug}?bhk=${p.bhkType}&minRent=${Math.round(p.monthlyRent * 0.7)}&maxRent=${Math.round(p.monthlyRent * 1.3)}`} />
        </div>
      </div>
      <MobileContactBar p={p} />
    </>
  );
}
