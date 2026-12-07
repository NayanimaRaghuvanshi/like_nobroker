"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { MapPin, SlidersHorizontal, X } from "lucide-react";
import { PhotoCarousel } from "@/components/property/PhotoCarousel";
import { Badge } from "@/components/shared/Badge";
import { EmptyState } from "@/components/shared/EmptyState";
import { Checkbox } from "@/components/ui/Checkbox";
import { RangeSlider } from "@/components/ui/RangeSlider";
import { CITIES } from "@/lib/data/geo";
import { toast } from "@/components/shared/Toast";
import { useAuthStore } from "@/store/useAuthStore";
import type { PGListing } from "@/lib/types";
import { cn, formatINR, titleCase } from "@/lib/utils";

type F = { localities: string[]; gender: string[]; sharing: string[]; meals: string[]; bathroom: string[]; budget: [number, number] };
const GENDER = [["male", "Male"], ["female", "Female"], ["unisex", "Unisex"]];
const SHARING = [["single", "Single"], ["double", "Double"], ["triple", "Triple"], ["quad", "Quad"]];
const MEALS = [["with", "With Meals"], ["without", "Without Meals"], ["optional", "Optional Meals"]];
const BATH = [["attached", "Attached Bathroom"], ["common", "Common Bathroom"]];

export function PGResults({ city, cityName, items, localities, initial }: {
  city: string; cityName: string; items: PGListing[]; localities: { slug: string; name: string }[];
  initial: { locality?: string; gender?: string; sharing?: string };
}) {
  const requireAuth = useAuthStore((s) => s.requireAuth);
  const [f, setF] = useState<F>({
    localities: initial.locality ? [initial.locality] : [], gender: initial.gender ? [initial.gender] : [],
    sharing: initial.sharing ? [initial.sharing] : [], meals: [], bathroom: [], budget: [5000, 25000],
  });
  const [sheet, setSheet] = useState(false);
  const toggle = (k: keyof Omit<F, "budget">, v: string) => setF((x) => ({ ...x, [k]: x[k].includes(v) ? x[k].filter((y) => y !== v) : [...x[k], v] }));

  const results = useMemo(() => items.filter((p) =>
    (!f.localities.length || f.localities.includes(p.locality)) &&
    (!f.gender.length || f.gender.includes(p.gender)) &&
    (!f.sharing.length || p.sharing.some((s) => f.sharing.includes(s))) &&
    (!f.meals.length || f.meals.includes(p.meals)) &&
    (!f.bathroom.length || f.bathroom.includes(p.attachedBathroom ? "attached" : "common")) &&
    p.priceFrom >= f.budget[0] && (f.budget[1] >= 25000 || p.priceFrom <= f.budget[1]),
  ).sort((a, b) => a.priceFrom - b.priceFrom), [items, f]);

  const panel = (
    <div className="space-y-5">
      <Group title="Locality">{localities.map((l) => <Checkbox key={l.slug} label={l.name} checked={f.localities.includes(l.slug)} onChange={() => toggle("localities", l.slug)} />)}</Group>
      <Group title="Gender">{GENDER.map(([v, l]) => <Checkbox key={v} label={l} checked={f.gender.includes(v)} onChange={() => toggle("gender", v)} />)}</Group>
      <Group title="Sharing">{SHARING.map(([v, l]) => <Checkbox key={v} label={l} checked={f.sharing.includes(v)} onChange={() => toggle("sharing", v)} />)}</Group>
      <Group title="Meals">{MEALS.map(([v, l]) => <Checkbox key={v} label={l} checked={f.meals.includes(v)} onChange={() => toggle("meals", v)} />)}</Group>
      <Group title="Room Type">{BATH.map(([v, l]) => <Checkbox key={v} label={l} checked={f.bathroom.includes(v)} onChange={() => toggle("bathroom", v)} />)}</Group>
      <Group title="Budget (per bed)"><RangeSlider min={5000} max={25000} step={500} value={f.budget} onChange={(b) => setF({ ...f, budget: b })} /></Group>
      <button onClick={() => setF({ localities: [], gender: [], sharing: [], meals: [], bathroom: [], budget: [5000, 25000] })} className="text-sm font-medium text-primary">Clear All Filters</button>
    </div>
  );

  return (
    <div className="container-ff py-6">
      <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <h1 className="font-heading text-xl font-semibold lg:text-2xl">PG &amp; Hostels in {cityName} — {results.length} results</h1>
        <div className="flex gap-2">
          {CITIES.map((c) => <Link key={c.slug} href={`/pg-hostel/${c.slug}`} className={cn("chip shrink-0 px-2.5 py-1 text-xs", c.slug === city && "chip-selected")}>{c.name}</Link>)}
        </div>
      </div>
      <div className="grid gap-6 lg:grid-cols-[280px_1fr]">
        <aside className="hidden h-fit rounded-xl border border-border bg-surface p-5 lg:sticky lg:top-24 lg:block">{panel}</aside>
        <div>
          {results.length === 0 ? (
            <EmptyState title="No PGs match your filters" description="Try widening your budget or selecting more localities." cta={{ label: "Clear filters", onClick: () => setF({ localities: [], gender: [], sharing: [], meals: [], bathroom: [], budget: [5000, 25000] }) }} />
          ) : (
            <div className="grid gap-5 md:grid-cols-2 2xl:grid-cols-3">
              {results.map((p) => (
                <article key={p.id} className="card card-lift overflow-hidden">
                  <div className="relative">
                    <PhotoCarousel photos={p.photos.map((url) => ({ url }))} alt={p.name} className="h-48" />
                    <span className="absolute left-2 top-2 rounded-full bg-white/95 px-2.5 py-1 text-xs font-semibold shadow-sm">{p.gender === "male" ? "👨 Male" : p.gender === "female" ? "👩 Female" : "👥 Unisex"}</span>
                  </div>
                  <div className="p-4">
                    <div className="text-lg font-bold tabular-nums text-primary">{formatINR(p.priceFrom)}<span className="text-sm font-medium text-text-secondary">/mo onwards</span></div>
                    <h2 className="font-sans text-sm font-semibold lg:text-sm">{p.name}</h2>
                    <div className="mt-1 flex items-center gap-1 text-sm text-text-secondary"><MapPin className="h-3.5 w-3.5" /> {titleCase(p.locality)}</div>
                    <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                      <span className="rounded-full bg-primary-light px-2 py-0.5 text-primary">{p.sharing.map((s) => titleCase(s)).join(" / ")} sharing</span>
                      <span className="rounded-full bg-accent-light px-2 py-0.5 text-accent-hover">{p.meals === "with" ? "🍛 Meals included" : p.meals === "optional" ? "🍛 Meals optional" : "No meals"}</span>
                      <span className="rounded-full bg-slate-100 px-2 py-0.5 text-text-secondary">{p.attachedBathroom ? "Attached bath" : "Common bath"}</span>
                    </div>
                    <div className="mt-2 text-xs text-text-muted">{p.amenities.join(" • ")}</div>
                    <div className="mt-3 flex items-center justify-between">
                      {p.isVerified ? <Badge variant="verified">Verified</Badge> : <span />}
                      <button onClick={() => requireAuth(() => toast("Request sent — the PG manager will call you shortly", "success"))} className="btn-primary btn-sm">Request Callback</button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
      <button onClick={() => setSheet(true)} aria-label="Filters" className="fixed bottom-20 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-lg lg:hidden"><SlidersHorizontal className="h-6 w-6" /></button>
      {sheet && (
        <div role="dialog" aria-modal="true" aria-label="Filters" className="fixed inset-0 z-[80] flex flex-col bg-surface animate-slide-up">
          <div className="flex items-center justify-between border-b border-border px-4 py-3"><h2 className="font-heading text-lg font-semibold lg:text-lg">Filters</h2><button onClick={() => setSheet(false)} aria-label="Close"><X className="h-6 w-6" /></button></div>
          <div className="flex-1 overflow-y-auto p-4">{panel}</div>
          <div className="border-t border-border p-4"><button onClick={() => setSheet(false)} className="btn-primary w-full">Apply ({results.length} results)</button></div>
        </div>
      )}
    </div>
  );
}

function Group({ title, children }: { title: string; children: React.ReactNode }) {
  return <div><div className="mb-1 text-sm font-semibold">{title}</div>{children}</div>;
}
