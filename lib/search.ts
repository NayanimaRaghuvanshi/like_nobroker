/**
 * Search over listings. In production this is backed by Meilisearch (faceted
 * search with typo tolerance, see `meiliIndexSettings`); the in-memory
 * implementation below mirrors the same filter semantics so the app runs
 * without external services.
 */
import { bhkLabel } from "./constants";
import { formatNumber } from "./utils";
import type { BHK, Facing, Furnishing, Property, PropertyAge, PropertyType, SearchParams, SearchResult, TenantType } from "./types";

export const meiliIndexSettings = {
  searchableAttributes: ["locality", "societyName", "city", "description"],
  filterableAttributes: [
    "city", "locality", "bhkType", "monthlyRent", "furnishing", "preferredTenant", "amenities",
    "floorNumber", "facing", "propertyAge", "propertyType", "status", "availableImmediately",
  ],
  sortableAttributes: ["monthlyRent", "createdAt", "builtUpArea"],
};

const list = <T extends string>(v: string | string[] | null | undefined): T[] | undefined => {
  if (!v) return undefined;
  const arr = (Array.isArray(v) ? v : v.split(",")).map((s) => s.trim()).filter(Boolean);
  return arr.length ? (arr as T[]) : undefined;
};
const num = (v: string | null | undefined) => {
  if (v == null || v === "") return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

/** Parse URLSearchParams / Next searchParams into typed SearchParams. */
export function parseSearchParams(sp: URLSearchParams | Record<string, string | string[] | undefined>): SearchParams {
  const get = (k: string) => {
    if (sp instanceof URLSearchParams) return sp.get(k);
    const v = sp[k];
    return Array.isArray(v) ? v.join(",") : v ?? null;
  };
  const bhk = list<string>(get("bhk"))?.map((b) => b.toUpperCase().replace(/\s/g, "")) as BHK[] | undefined;
  return {
    city: get("city") ?? undefined,
    locality: get("locality") ?? undefined,
    bhk,
    minRent: num(get("minRent")),
    maxRent: num(get("maxRent")),
    furnishing: list<Furnishing>(get("furnishing")),
    availability: (get("availability") as SearchParams["availability"]) ?? undefined,
    tenant: list<TenantType>(get("tenant")),
    amenities: list<string>(get("amenities")),
    floor: list<string>(get("floor")),
    facing: list<Facing>(get("facing")),
    age: list<PropertyAge>(get("age")),
    type: list<PropertyType>(get("type")),
    sort: (get("sort") as SearchParams["sort"]) ?? undefined,
    page: num(get("page")),
    perPage: num(get("perPage")),
    q: get("q") ?? undefined,
  };
}

/** Serialise filters (not city/locality, which live in the path) to a query string. */
export function toQueryString(p: SearchParams, extra: Record<string, string | undefined> = {}) {
  const q = new URLSearchParams();
  const set = (k: string, v: unknown) => {
    if (v == null || v === "" || (Array.isArray(v) && !v.length)) return;
    q.set(k, Array.isArray(v) ? v.join(",") : String(v));
  };
  set("bhk", p.bhk);
  set("minRent", p.minRent);
  set("maxRent", p.maxRent);
  set("furnishing", p.furnishing);
  if (p.availability && p.availability !== "any") set("availability", p.availability);
  set("tenant", p.tenant);
  set("amenities", p.amenities);
  set("floor", p.floor);
  set("facing", p.facing);
  set("age", p.age);
  set("type", p.type);
  if (p.sort && p.sort !== "relevance") set("sort", p.sort);
  if (p.page && p.page > 1) set("page", p.page);
  set("q", p.q);
  for (const [k, v] of Object.entries(extra)) set(k, v);
  return q.toString();
}

export function activeFilterCount(p: SearchParams) {
  return (
    (p.bhk?.length ?? 0) +
    (p.minRent || p.maxRent ? 1 : 0) +
    (p.furnishing?.length ?? 0) +
    (p.availability && p.availability !== "any" ? 1 : 0) +
    (p.tenant?.length ?? 0) +
    (p.amenities?.length ?? 0) +
    (p.floor?.length ?? 0) +
    (p.facing?.length ?? 0) +
    (p.age?.length ?? 0) +
    (p.type?.length ?? 0)
  );
}

function floorMatches(floor: number, buckets: string[]) {
  return buckets.some((b) => {
    if (b === "0") return floor === 0;
    if (b === "13+") return floor >= 13;
    const [lo, hi] = b.split("-").map(Number);
    return floor >= lo && floor <= hi;
  });
}

export function matches(p: Property, s: SearchParams, now = Date.now()) {
  if (p.status !== "active") return false;
  if (s.city && p.city !== s.city) return false;
  if (s.locality && p.locality !== s.locality) return false;
  if (s.bhk?.length && !s.bhk.includes(p.bhkType)) return false;
  if (s.minRent != null && p.monthlyRent < s.minRent) return false;
  if (s.maxRent != null && s.maxRent > 0 && p.monthlyRent > s.maxRent) return false;
  if (s.furnishing?.length && !s.furnishing.includes(p.furnishing)) return false;
  if (s.availability && s.availability !== "any") {
    if (s.availability === "immediate" && !p.availableImmediately) return false;
    if (s.availability !== "immediate" && !p.availableImmediately) {
      const limit = now + Number(s.availability) * 86400000;
      if (!p.availableFrom || new Date(p.availableFrom).getTime() > limit) return false;
    }
  }
  if (s.tenant?.length && !s.tenant.some((t) => p.preferredTenant.includes(t))) return false;
  if (s.amenities?.length && !s.amenities.every((a) => p.amenities.includes(a))) return false;
  if (s.floor?.length && !floorMatches(p.floorNumber, s.floor)) return false;
  if (s.facing?.length && !s.facing.includes(p.facing)) return false;
  if (s.age?.length && !s.age.includes(p.propertyAge)) return false;
  if (s.type?.length && !s.type.includes(p.propertyType)) return false;
  if (s.q) {
    const q = s.q.toLowerCase();
    const hay = `${p.locality} ${p.societyName ?? ""} ${p.city} ${p.description ?? ""}`.toLowerCase();
    if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
  }
  return true;
}

function relevance(p: Property, now: number) {
  const ageDays = (now - new Date(p.createdAt).getTime()) / 86400000;
  return (p.isBoosted ? 50 : 0) + (p.isVerified ? 20 : 0) + Math.max(0, 30 - ageDays) + p.photos.length;
}

export function runSearch(all: Property[], s: SearchParams, now = Date.now()): SearchResult {
  const perPage = Math.min(50, Math.max(1, s.perPage ?? 20));
  const filtered = all.filter((p) => matches(p, s, now));
  const sorted = [...filtered];
  switch (s.sort) {
    case "price_asc": sorted.sort((a, b) => a.monthlyRent - b.monthlyRent); break;
    case "price_desc": sorted.sort((a, b) => b.monthlyRent - a.monthlyRent); break;
    case "newest": sorted.sort((a, b) => b.createdAt.localeCompare(a.createdAt)); break;
    case "area_asc": sorted.sort((a, b) => a.builtUpArea - b.builtUpArea); break;
    default: sorted.sort((a, b) => relevance(b, now) - relevance(a, now));
  }
  const total = sorted.length;
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const page = Math.min(Math.max(1, s.page ?? 1), totalPages);
  return { items: sorted.slice((page - 1) * perPage, page * perPage), total, page, perPage, totalPages };
}

/** "2 BHK Flats for Rent in Koramangala — 342 results" */
export function headingFor(p: SearchParams, cityName?: string, localityName?: string, total?: number) {
  const bhk = p.bhk?.length === 1 ? `${bhkLabel(p.bhk[0])} ` : "";
  const where = localityName ? ` in ${localityName}` : cityName ? ` in ${cityName}` : "";
  return `${bhk}Flats for Rent${where}${total != null ? ` — ${formatNumber(total)} results` : ""}`;
}

