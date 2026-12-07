"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Loader2, SlidersHorizontal } from "lucide-react";
import { SearchBar } from "./SearchBar";
import { FilterPanel } from "./FilterPanel";
import { FilterBottomSheet } from "./FilterBottomSheet";
import { SortDropdown } from "./SortDropdown";
import { ViewToggle, type View } from "./ViewToggle";
import type { MapMarker } from "./MapView";
import { PropertyCard } from "@/components/property/PropertyCard";
import { PropertyCardHorizontal } from "@/components/property/PropertyCardHorizontal";
import { SkeletonCard } from "@/components/shared/SkeletonCard";
import { EmptyState } from "@/components/shared/EmptyState";
import { activeFilterCount, headingFor, toQueryString } from "@/lib/search";
import { useSearchStore } from "@/store/useSearchStore";
import { bhkLabel, furnishingLabel } from "@/lib/constants";
import type { Property, SearchParams, SearchResult } from "@/lib/types";
import { cn, formatINR, formatINRShort, propertyUrl, titleCase } from "@/lib/utils";

const MapView = dynamic(() => import("./MapView").then((m) => m.MapView), { ssr: false, loading: () => <div className="skeleton h-full min-h-[480px] rounded-xl" /> });

const esc = (s: string) => s.replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

export function SearchResults({ initial, initialParams, city, cityName, locality, localityName, center, nearbyLocalities, basePath }: {
  initial: SearchResult;
  initialParams: SearchParams;
  city?: string;
  cityName?: string;
  locality?: string;
  localityName?: string;
  center: { lat: number; lng: number };
  nearbyLocalities: { slug: string; name: string }[];
  basePath: string;
}) {
  const storedView = useSearchStore((s) => s.view);
  const setStoredView = useSearchStore((s) => s.setView);
  const setCity = useSearchStore((s) => s.setCity);
  const [view, setView] = useState<View>("list");
  const [params, setParams] = useState<SearchParams>(initialParams);
  const [result, setResult] = useState(initial);
  const [items, setItems] = useState<Property[]>(initial.items);
  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [sheet, setSheet] = useState(false);
  const [mapItems, setMapItems] = useState<Property[] | null>(null);
  const [polygonIds, setPolygonIds] = useState<string[] | null>(null);
  const [isDesktop, setIsDesktop] = useState(true);
  const first = useRef(true);
  const sentinel = useRef<HTMLDivElement>(null);
  const listTop = useRef<HTMLDivElement>(null);

  useEffect(() => { setView(storedView); }, [storedView]);
  // Prefill from saved seeker preferences when the URL carries no filters.
  const prefs = useSearchStore((s) => s.prefs);
  const [usingPrefs, setUsingPrefs] = useState(false);
  useEffect(() => {
    if (activeFilterCount(initialParams) > 0) return;
    const fromPrefs: SearchParams = {
      ...initialParams,
      bhk: prefs.bhk.length ? prefs.bhk : undefined,
      minRent: prefs.minRent ?? undefined,
      maxRent: prefs.maxRent ?? undefined,
      furnishing: prefs.furnishing.length ? prefs.furnishing : undefined,
      tenant: prefs.tenant ? [prefs.tenant] : undefined,
      amenities: prefs.amenities.length ? prefs.amenities : undefined,
    };
    if (activeFilterCount(fromPrefs) > 0) { setParams(fromPrefs); setUsingPrefs(true); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useEffect(() => { if (city) setCity(city); }, [city, setCity]);
  useEffect(() => {
    const mq = window.matchMedia("(min-width: 768px)");
    const on = () => setIsDesktop(mq.matches);
    on();
    mq.addEventListener("change", on);
    return () => mq.removeEventListener("change", on);
  }, []);

  const fetchPage = useCallback(async (p: SearchParams, perPage = 20) => {
    const qs = toQueryString(p, { city, locality, perPage: String(perPage) });
    const r = await fetch(`/api/properties?${qs}`);
    return (await r.json()) as SearchResult;
  }, [city, locality]);

  // Filter/sort/page change → debounce 300ms → update URL + refetch (skeletons while loading).
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    setLoading(true);
    const t = setTimeout(async () => {
      const qs = toQueryString(params);
      window.history.replaceState(null, "", `${basePath}${qs ? `?${qs}` : ""}`);
      try {
        const r = await fetchPage(params);
        setResult(r);
        setItems(r.items);
        setMapItems(null);
      } finally { setLoading(false); }
    }, 300);
    return () => clearTimeout(t);
  }, [params, basePath, fetchPage]);

  // Map view shows up to 50 results across pages.
  useEffect(() => {
    if (view !== "map" || mapItems) return;
    void fetchPage({ ...params, page: 1 }, 50).then((r) => setMapItems(r.items));
  }, [view, mapItems, params, fetchPage]);

  // Mobile infinite scroll: load next 10 when within 500px of the bottom.
  const hasMore = items.length < result.total;
  const loadMore = useCallback(async () => {
    if (loadingMore || !hasMore) return;
    setLoadingMore(true);
    try {
      const r = await fetchPage({ ...params, page: Math.floor(items.length / 10) + 1 }, 10);
      setItems((prev) => [...prev, ...r.items.filter((x) => !prev.some((y) => y.id === x.id))]);
    } finally { setLoadingMore(false); }
  }, [loadingMore, hasMore, fetchPage, params, items.length]);

  useEffect(() => {
    if (isDesktop || view === "map" || !sentinel.current) return;
    const io = new IntersectionObserver(([e]) => e.isIntersecting && void loadMore(), { rootMargin: "500px" });
    io.observe(sentinel.current);
    return () => io.disconnect();
  }, [isDesktop, view, loadMore]);

  const changeView = (v: View) => { setView(v); setStoredView(v); };
  const update = (p: SearchParams) => setParams(p);
  const goPage = (page: number) => { setParams({ ...params, page }); listTop.current?.scrollIntoView({ behavior: "smooth" }); };
  const count = activeFilterCount(params);

  const markers: MapMarker[] = useMemo(() => (mapItems ?? items).map((p) => ({
    id: p.id, lat: p.lat, lng: p.lng, label: formatINRShort(p.monthlyRent),
    popup: `<a href="${propertyUrl(p)}" class="block text-text-primary no-underline">
      <img src="${esc(p.photos[0]?.url ?? "")}" alt="" class="h-32 w-full object-cover" loading="lazy" />
      <div class="p-3">
        <div class="text-base font-bold text-primary">${formatINR(p.monthlyRent)}/mo</div>
        <div class="text-sm font-medium">${bhkLabel(p.bhkType)} • ${esc(furnishingLabel(p.furnishing))}</div>
        <div class="text-xs text-text-secondary">📍 ${esc(titleCase(p.locality))}</div>
        <span class="mt-2 block rounded-lg bg-primary py-1.5 text-center text-sm font-semibold text-white">View Details</span>
      </div></a>`,
  })), [mapItems, items]);
  const mapList = (mapItems ?? items).filter((p) => !polygonIds || polygonIds.includes(p.id));

  // Desktop shows the current page; mobile shows the accumulated infinite list.
  const visible = items;

  return (
    <>
      <div className="sticky top-14 z-40 border-b border-border bg-surface py-3 shadow-sm lg:top-14">
        <div className="container-ff">
          <SearchBar
            variant="compact"
            initial={{ city, locality, localityName, bhk: params.bhk, minRent: params.minRent, maxRent: params.maxRent }}
            preserveQuery={toQueryString(params)}
            onMoreFilters={() => setSheet(true)}
            filterCount={count}
          />
        </div>
      </div>

      <div className="container-ff py-6" ref={listTop}>
        <nav aria-label="Breadcrumb" className="mb-2 text-xs text-text-secondary">
          <Link href="/" className="hover:text-primary">Home</Link> ›{" "}
          <Link href="/flats-for-rent" className="hover:text-primary">Flats for Rent</Link>
          {cityName && <> › <Link href={`/flats-for-rent/${city}`} className="hover:text-primary">{cityName}</Link></>}
          {localityName && <> › <span className="text-text-primary">{localityName}</span></>}
        </nav>
        {usingPrefs && (
          <div className="mb-4 flex items-center justify-between rounded-lg bg-primary-light px-4 py-2.5 text-sm text-primary">
            <span>Showing results with your saved preferences.</span>
            <button onClick={() => { setUsingPrefs(false); update({ sort: params.sort }); }} className="font-semibold hover:underline">Clear</button>
          </div>
        )}
        <div className="mb-5 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <h1 className="font-heading text-xl font-semibold lg:text-xl">{headingFor(params, cityName, localityName, result.total)}</h1>
          <div className="flex items-center gap-2">
            <SortDropdown value={params.sort ?? "relevance"} onChange={(s) => update({ ...params, sort: s as SearchParams["sort"], page: undefined })} />
            <ViewToggle value={view} onChange={changeView} />
          </div>
        </div>

        <div className={cn("grid gap-6", view !== "map" && "lg:grid-cols-[280px_1fr]")}>
          {view !== "map" && (
            <aside className="hidden h-fit lg:sticky lg:top-36 lg:block lg:max-h-[calc(100vh-10rem)] lg:overflow-y-auto lg:no-scrollbar">
              <FilterPanel value={params} onChange={update} />
            </aside>
          )}

          <div className="min-w-0">
            {view === "map" ? (
              <div className="grid gap-4 xl:grid-cols-2">
                <MapView markers={markers} center={center} zoom={locality ? 14 : city ? 11 : 5} draw onPolygon={setPolygonIds} className="h-[60vh] xl:sticky xl:top-36 xl:h-[calc(100vh-11rem)]" />
                <div className="hidden space-y-4 xl:block">
                  {polygonIds && <p className="text-sm text-text-secondary">{mapList.length} properties in the drawn area</p>}
                  {mapList.slice(0, 30).map((p) => <PropertyCardHorizontal key={p.id} p={p} />)}
                </div>
              </div>
            ) : loading ? (
              <div className={cn(view === "grid" ? "grid gap-5 md:grid-cols-2 2xl:grid-cols-3" : "space-y-4")}>
                {[0, 1, 2].map((i) => <SkeletonCard key={i} horizontal={view === "list"} />)}
              </div>
            ) : visible.length === 0 ? (
              <EmptyState illustration="search" title="No flats found matching your filters" description="Try expanding your budget or removing some filters.">
                <ul className="mt-4 space-y-1 text-sm text-text-secondary">
                  <li>• Try expanding your budget</li>
                  <li>• <button onClick={() => update({ sort: params.sort })} className="font-medium text-primary hover:underline">Remove some filters</button></li>
                </ul>
                {nearbyLocalities.length > 0 && (
                  <div className="mt-4">
                    <div className="mb-2 text-sm font-medium">Search in nearby localities:</div>
                    <div className="flex flex-wrap justify-center gap-2">
                      {nearbyLocalities.map((l) => <Link key={l.slug} href={`/flats-for-rent/${city}/${l.slug}`} className="chip">{l.name}</Link>)}
                    </div>
                  </div>
                )}
              </EmptyState>
            ) : (
              <>
                <div className={cn(view === "grid" ? "grid gap-5 md:grid-cols-2 2xl:grid-cols-3" : "space-y-4")}>
                  {(isDesktop ? visible.slice(0, result.perPage) : visible).map((p, i) =>
                    view === "grid" ? <PropertyCard key={p.id} p={p} eager={i < 3} /> : <PropertyCardHorizontal key={p.id} p={p} eager={i < 2} />,
                  )}
                </div>
                {isDesktop ? (
                  result.totalPages > 1 && <Pagination page={result.page} total={result.totalPages} onPage={goPage} />
                ) : (
                  <div ref={sentinel} className="flex justify-center py-6">
                    {loadingMore ? <Loader2 className="h-6 w-6 animate-spin text-primary" /> : hasMore ? (
                      <button onClick={() => void loadMore()} className="btn-secondary">Load More</button>
                    ) : <span className="text-sm text-text-muted">You&apos;ve seen all {result.total} results</span>}
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </div>

      <button onClick={() => setSheet(true)} aria-label="Filters" className="fixed bottom-20 right-4 z-40 flex h-14 w-14 items-center justify-center rounded-full bg-primary text-white shadow-lg lg:hidden">
        <SlidersHorizontal className="h-6 w-6" />
        {count > 0 && <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-[11px] font-semibold">{count}</span>}
      </button>
      <FilterBottomSheet open={sheet} onClose={() => setSheet(false)} value={params} onApply={update} city={city} locality={locality} />
    </>
  );
}

function Pagination({ page, total, onPage }: { page: number; total: number; onPage: (p: number) => void }) {
  const pages: (number | "…")[] = [];
  for (let i = 1; i <= total; i++) {
    if (i === 1 || i === total || Math.abs(i - page) <= 1) pages.push(i);
    else if (pages[pages.length - 1] !== "…") pages.push("…");
  }
  return (
    <nav aria-label="Pagination" className="mt-8 flex flex-wrap items-center justify-center gap-1.5">
      <button disabled={page <= 1} onClick={() => onPage(page - 1)} className="btn-secondary btn-sm">← Previous</button>
      {pages.map((p, i) => p === "…" ? <span key={`e${i}`} className="px-2 text-text-muted">…</span> : (
        <button key={p} onClick={() => onPage(p)} aria-current={p === page ? "page" : undefined} className={cn("h-9 min-w-9 rounded-lg px-2 text-sm font-medium tabular-nums", p === page ? "bg-primary text-white" : "border border-border bg-surface hover:border-primary hover:text-primary")}>{p}</button>
      ))}
      <button disabled={page >= total} onClick={() => onPage(page + 1)} className="btn-secondary btn-sm">Next →</button>
    </nav>
  );
}
