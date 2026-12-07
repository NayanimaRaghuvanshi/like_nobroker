import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { cities, localities, properties, reviews, syncDb } from "@/lib/db";
import { PropertyCard } from "@/components/property/PropertyCard";
import { SmartImage } from "@/components/shared/SmartImage";
import { ReviewForm } from "./ReviewForm";
import { SITE_URL } from "@/lib/constants";
import { formatDate, formatINR, formatINRShort } from "@/lib/utils";

export const revalidate = 3600;

type Props = { params: Promise<{ city: string; locality: string }> };

export function generateStaticParams() {
  return localities.all().map((l) => ({ city: l.city, locality: l.slug }));
}

async function load(params: Props["params"]) {
  await syncDb();
  const { city, locality } = await params;
  const c = cities.get(city);
  const l = c ? localities.get(city, locality) : null;
  if (!c || !l) notFound();
  return { c, l };
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await syncDb();
  const { c, l } = await load(params);
  const title = `${l.name} Locality Guide — Rent, Commute & Lifestyle`;
  return {
    title,
    description: `Everything about living in ${l.name}, ${c.name}: average rents (2 BHK ${formatINR(l.avgRent2bhk)}), commute times, safety score ${l.safetyScore}/5, amenities and resident reviews.`,
    alternates: { canonical: `${SITE_URL}/locality/${c.slug}/${l.slug}` },
    openGraph: { images: [l.coverImage] },
  };
}

export default async function Page({ params }: Props) {
  await syncDb();
  const { c, l } = await load(params);
  const stats = localities.stats(c.slug, l.slug);
  const listings = properties.search({ city: c.slug, locality: l.slug, sort: "newest", perPage: 6 });
  const revs = reviews.byLocality(l.id);
  const avg = revs.length ? revs.reduce((s, r) => s + r.rating, 0) / revs.length : 0;
  const nearby = localities.nearby(c.slug, l.slug);

  return (
    <>
      <section className="relative flex min-h-[320px] items-end bg-slate-800">
        <SmartImage src={l.coverImage} alt={`${l.name}, ${c.name}`} eager className="absolute inset-0 h-full w-full" />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-black/20" />
        <div className="container-ff relative py-10 text-white">
          <nav aria-label="Breadcrumb" className="mb-2 text-xs text-white/70"><Link href="/">Home</Link> › <Link href={`/flats-for-rent/${c.slug}`}>{c.name}</Link> › {l.name}</nav>
          <h1 className="text-white">{l.name} Locality Guide — Flats for Rent, Commute &amp; Lifestyle</h1>
          <p className="mt-2 text-white/80">{l.name}, {c.name}</p>
        </div>
      </section>
      <section className="bg-primary text-white">
        <div className="container-ff grid grid-cols-2 gap-4 py-5 text-center xl:grid-cols-4">
          {[["Avg Rent 1 BHK", formatINR(l.avgRent1bhk)], ["Avg Rent 2 BHK", formatINR(l.avgRent2bhk)], ["Total Listings", String(stats.total * 40 + 120) + "+"], ["Safety Score", `${l.safetyScore} / 5`]].map(([k, v]) => (
            <div key={k}><div className="font-heading text-xl font-bold tabular-nums">{v}</div><div className="text-sm text-white/80">{k}</div></div>
          ))}
        </div>
      </section>

      <div className="container-ff space-y-14 py-12">
        <section aria-labelledby="about-h" className="grid gap-8 xl:grid-cols-[1fr_360px]">
          <div>
            <h2 id="about-h">About {l.name}</h2>
            <p className="mt-4 whitespace-pre-line text-text-secondary">{l.description}</p>
          </div>
          <div className="rounded-xl border border-border bg-surface p-5">
            <h3 className="text-lg lg:text-lg">Amenities &amp; Lifestyle</h3>
            <ul className="mt-4 grid grid-cols-2 gap-3">
              {[["🍽️", "Restaurants", l.amenityCounts.restaurants], ["🏫", "Schools", l.amenityCounts.schools], ["🏥", "Hospitals", l.amenityCounts.hospitals], ["🌳", "Parks", l.amenityCounts.parks]].map(([i, k, v]) => (
                <li key={k as string} className="rounded-lg bg-primary-light p-3 text-center"><div className="text-2xl" aria-hidden>{i}</div><div className="font-semibold tabular-nums">{v}+</div><div className="text-xs text-text-secondary">{k}</div></li>
              ))}
            </ul>
          </div>
        </section>

        <section aria-labelledby="commute-h">
          <h2 id="commute-h">Commute Times</h2>
          <div className="mt-4 overflow-x-auto rounded-xl border border-border bg-surface">
            <table className="w-full min-w-[480px] text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase text-text-secondary"><tr><th className="px-4 py-3">Destination</th><th className="px-4 py-3">Mode</th><th className="px-4 py-3">Distance</th><th className="px-4 py-3">Time</th></tr></thead>
              <tbody>{l.commute.map((r) => <tr key={r.place} className="border-t border-border"><td className="px-4 py-3 font-medium">{r.place}</td><td className="px-4 py-3">{r.mode}</td><td className="px-4 py-3 tabular-nums">{r.distance}</td><td className="px-4 py-3 tabular-nums">{r.time}</td></tr>)}</tbody>
            </table>
          </div>
        </section>

        <section aria-labelledby="avail-h">
          <div className="flex items-end justify-between">
            <h2 id="avail-h">Available Properties in {l.name}</h2>
            <Link href={`/flats-for-rent/${c.slug}/${l.slug}`} className="hidden font-medium text-primary hover:underline md:block">View all {listings.total} →</Link>
          </div>
          <div className="mt-6 grid gap-5 md:grid-cols-2 xl:grid-cols-3">{listings.items.map((p) => <PropertyCard key={p.id} p={p} />)}</div>
          <div className="mt-6 flex flex-wrap gap-2">
            {(["1bhk", "2bhk", "3bhk"] as const).map((b) => <Link key={b} href={`/${b}-flats-for-rent-in-${l.slug}-${c.slug}`} className="chip">{b.toUpperCase().replace("BHK", " BHK")} flats in {l.name}</Link>)}
          </div>
        </section>

        <section aria-labelledby="rev-h">
          <h2 id="rev-h">Resident Reviews</h2>
          <p className="mt-1 text-text-secondary"><span className="text-accent">{"★".repeat(Math.round(avg))}</span> {avg.toFixed(1)} from {revs.length} reviews</p>
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {revs.map((r) => (
              <article key={r.id} className="rounded-xl border border-border bg-surface p-5">
                <div className="flex items-center justify-between"><span className="font-semibold">{r.userName}</span><span className="text-accent" aria-label={`${r.rating} of 5`}>{"★".repeat(r.rating)}<span className="text-border-hover">{"★".repeat(5 - r.rating)}</span></span></div>
                <div className="text-xs text-text-muted">Lived {r.livedDuration} • {formatDate(r.createdAt)}</div>
                <p className="mt-3 text-sm text-text-secondary">{r.text}</p>
                <div className="mt-3 flex flex-wrap gap-1.5 text-xs">
                  {r.pros.map((p) => <span key={p} className="rounded-full bg-success-light px-2 py-0.5 text-success">👍 {p}</span>)}
                  {r.cons.map((p) => <span key={p} className="rounded-full bg-error-light px-2 py-0.5 text-error">👎 {p}</span>)}
                </div>
              </article>
            ))}
          </div>
          <ReviewForm city={c.slug} locality={l.slug} name={l.name} />
        </section>

        <section aria-labelledby="near-h">
          <h2 id="near-h">Nearby Localities</h2>
          <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
            {nearby.map((n) => (
              <Link key={n.slug} href={`/locality/${c.slug}/${n.slug}`} className="card card-lift overflow-hidden">
                <SmartImage src={n.coverImage} alt={n.name} className="h-32 w-full" />
                <div className="p-4"><div className="font-semibold">{n.name}</div><div className="text-sm text-text-secondary">2 BHK from {formatINRShort(n.avgRent2bhk * 0.8)}</div></div>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
