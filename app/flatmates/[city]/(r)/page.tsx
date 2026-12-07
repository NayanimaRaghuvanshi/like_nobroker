import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { cities, flatmates, localities, syncDb } from "@/lib/db";
import { FlatmateFinder } from "./FlatmateFinder";
import { SITE_URL } from "@/lib/constants";

type Props = { params: Promise<{ city: string }>; searchParams: Promise<Record<string, string | undefined>> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  await syncDb();
  const c = cities.get((await params).city);
  if (!c) return {};
  return {
    title: `Find Flatmates & Roommates in ${c.name}`,
    description: `Find compatible flatmates in ${c.name}. Match on budget, locality and lifestyle — zero brokerage.`,
    alternates: { canonical: `${SITE_URL}/flatmates/${c.slug}` },
  };
}

export default async function Page({ params, searchParams }: Props) {
  await syncDb();
  const c = cities.get((await params).city);
  if (!c) notFound();
  const sp = await searchParams;
  return (
    <FlatmateFinder city={c.slug} cityName={c.name} items={flatmates.byCity(c.slug)}
      localities={localities.byCity(c.slug).map((l) => ({ slug: l.slug, name: l.name }))}
      initial={{ locality: sp.locality, budget: sp.budget ? Number(sp.budget) : undefined, gender: sp.gender }} />
  );
}
