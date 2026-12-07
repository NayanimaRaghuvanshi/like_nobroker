import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cities, localities, pgs, syncDb } from "@/lib/db";
import { PGResults } from "./PGResults";
import { SITE_URL } from "@/lib/constants";

type Props = { params: Promise<{ city: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await syncDb();
  const c = cities.get((await params).city);
  if (!c) return {};
  return {
    title: `PG & Hostels in ${c.name} — With Meals, Single & Sharing Rooms`,
    description: `Find verified PGs and hostels in ${c.name} for men and women. Compare sharing options, meals and amenities with zero brokerage.`,
    alternates: { canonical: `${SITE_URL}/pg-hostel/${c.slug}` },
  };
}

export default async function Page({ params, searchParams }: Props) {
  await syncDb();
  const c = cities.get((await params).city);
  if (!c) notFound();
  const sp = await searchParams;
  const locs = localities.byCity(c.slug).map((l) => ({ slug: l.slug, name: l.name }));
  return <PGResults city={c.slug} cityName={c.name} items={pgs.byCity(c.slug)} localities={locs} initial={{ locality: sp.locality, gender: sp.gender, sharing: sp.sharing }} />;
}
