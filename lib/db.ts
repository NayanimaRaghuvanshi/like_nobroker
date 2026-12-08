/**
 * Data access layer.
 *
 * The app ships with an in-memory store seeded from lib/data/seed.ts so it
 * runs with zero infrastructure. Every page and API route goes through the
 * functions exported here, so moving to PostgreSQL + PostGIS means
 * re-implementing this module with Prisma (see prisma/schema.prisma and
 * lib/prisma.ts) — callers do not change.
 */
import "server-only";
import { kv } from "./kv";
import type {
  Enquiry, EnquiryStatus, FlatmateProfile, Locality, PGListing, Property, Review, SearchAlert, SearchParams, User,
} from "./types";
import { runSearch } from "./search";
import { seedAlerts, seedEnquiries, seedFlatmates, seedLocalities, seedPGs, seedProperties, seedReviews, seedUsers } from "./data/seed";
import { CITIES, getCity } from "./data/geo";
import { haversineKm, slugify } from "./utils";
import { bhkLabel } from "./constants";

interface Store {
  users: User[];
  properties: Property[];
  localities: Locality[];
  shortlists: { userId: string; propertyId: string; createdAt: string }[];
  enquiries: Enquiry[];
  alerts: SearchAlert[];
  reviews: Review[];
  pgs: PGListing[];
  flatmates: FlatmateProfile[];
  rejections: Map<string, string>;
}

function createStore(): Store {
  const users = seedUsers();
  const owners = users.filter((u) => u.role === "owner");
  const properties = seedProperties(owners);
  const localities = seedLocalities();
  return {
    users,
    properties,
    localities,
    shortlists: properties.slice(3, 9).map((p, i) => ({ userId: "u-seeker-1", propertyId: p.id, createdAt: new Date(Date.now() - i * 86400000).toISOString() })),
    enquiries: seedEnquiries(properties),
    alerts: seedAlerts(),
    reviews: seedReviews(localities),
    pgs: seedPGs(localities),
    flatmates: seedFlatmates(localities),
    rejections: new Map(),
  };
}

// Survive Next.js dev hot reloads.
const g = globalThis as unknown as { __ffStore?: Store; __ffSync?: SyncState };
const store = (g.__ffStore ??= createStore());

// ───────────────────────────── Persistence ─────────────────────────────
/*
 * The seed data is regenerated identically in every server instance. Everything users change is
 * recorded as an entity snapshot in an append-only Redis list; each instance replays that log
 * (from its own cursor) before reading and pushes its own changes before responding. Replaying
 * in log order makes all instances converge. Without Redis (local dev) this is a no-op.
 */
type Collection = "users" | "properties" | "shortlists" | "enquiries" | "alerts" | "reviews" | "flatmates" | "rejections";
type Op = { c: Collection; put?: unknown; del?: string };
type SyncState = { cursor: number; pending: Op[]; views: Map<string, number>; viewsAt: number; baseViews: Map<string, number>; chain: Promise<void> };

const LOG_KEY = "ff:log";
const VIEWS_KEY = "ff:views";
const sync: SyncState = (g.__ffSync ??= {
  cursor: 0, pending: [], views: new Map(), viewsAt: 0, chain: Promise.resolve(),
  baseViews: new Map(store.properties.map((p) => [p.id, p.viewCount] as [string, number])),
} satisfies SyncState);

const shortlistKey = (s: { userId: string; propertyId: string }) => `${s.userId}:${s.propertyId}`;
const keyOf = (c: Collection, v: Record<string, unknown>) =>
  c === "shortlists" ? shortlistKey(v as { userId: string; propertyId: string }) : String(v.id);

function record(c: Collection, value: object) {
  if (kv) sync.pending.push({ c, put: JSON.parse(JSON.stringify(value)) });
}
function recordDelete(c: Collection, key: string) {
  if (kv) sync.pending.push({ c, del: key });
}

function apply(op: Op) {
  if (op.c === "rejections") {
    if (op.put) { const r = op.put as { id: string; reason: string }; store.rejections.set(r.id, r.reason); }
    if (op.del) store.rejections.delete(op.del);
    return;
  }
  const list = store[op.c] as unknown as Record<string, unknown>[];
  const key = op.del ?? keyOf(op.c, op.put as Record<string, unknown>);
  const i = list.findIndex((x) => keyOf(op.c, x) === key);
  if (op.del !== undefined) {
    if (i >= 0) list.splice(i, 1);
  } else if (i >= 0) {
    // Mutate in place so references held elsewhere stay valid.
    Object.assign(list[i], op.put);
  } else {
    const newestFirst = op.c !== "users" && op.c !== "properties";
    if (newestFirst) list.unshift(op.put as Record<string, unknown>);
    else list.push(op.put as Record<string, unknown>);
    if (op.c === "properties") sync.baseViews.set(key, (op.put as Property).viewCount ?? 0);
  }
}

async function runSync() {
  if (!kv) return;
  const pending = sync.pending.splice(0);
  const views = [...sync.views];
  sync.views.clear();
  const wantViews = Date.now() - sync.viewsAt > 30_000;
  const cmds: (string | number)[][] = [];
  if (pending.length) cmds.push(["RPUSH", LOG_KEY, ...pending.map((o) => JSON.stringify(o))]);
  for (const [id, n] of views) cmds.push(["HINCRBY", VIEWS_KEY, id, n]);
  cmds.push(["LRANGE", LOG_KEY, sync.cursor, -1]);
  if (wantViews) cmds.push(["HGETALL", VIEWS_KEY]);
  let res: unknown[];
  try {
    res = await kv.pipeline(cmds);
  } catch (e) {
    // Keep unsent changes for the next attempt.
    sync.pending.unshift(...pending);
    for (const [id, n] of views) sync.views.set(id, (sync.views.get(id) ?? 0) + n);
    console.error("[db] sync failed:", e);
    throw e;
  }
  const log = (res[pending.length ? 1 + views.length : views.length] as string[]) ?? [];
  for (const raw of log) {
    try { apply(JSON.parse(raw) as Op); } catch (e) { console.error("[db] bad log entry", e); }
  }
  sync.cursor += log.length;
  if (wantViews) {
    const flat = (res[res.length - 1] as string[]) ?? [];
    for (let i = 0; i < flat.length; i += 2) {
      const p = store.properties.find((x) => x.id === flat[i]);
      if (p) p.viewCount = (sync.baseViews.get(p.id) ?? 0) + Number(flat[i + 1]);
    }
    sync.viewsAt = Date.now();
  }
}

/**
 * Bring this instance up to date with shared storage and push local changes.
 * Call before reading (pages, route handlers) and again after writing.
 */
export function syncDb(): Promise<void> {
  if (!kv) return Promise.resolve();
  const next = sync.chain.then(runSync, runSync);
  sync.chain = next.catch(() => {});
  return next;
}
export const persistenceEnabled = !!kv;

const nowIso = () => new Date().toISOString();
const uid = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;

// ───────────────────────────── Users ─────────────────────────────
export const users = {
  byId: (id: string) => store.users.find((u) => u.id === id) ?? null,
  byPhone: (phone: string) => store.users.find((u) => u.phone === phone) ?? null,
  all: () => store.users,
  create(phone: string, data: Partial<Pick<User, "name" | "email" | "role" | "passwordHash">> = {}): User {
    const u: User = {
      id: uid("u"), phone, name: null, email: null, role: "seeker", phoneVerified: false,
      avatarUrl: null, subscriptionPlan: "free", createdAt: nowIso(), passwordHash: null, ...data,
    };
    store.users.push(u);
    record("users", u);
    return u;
  },
  update(id: string, data: Partial<Pick<User, "name" | "email" | "role" | "subscriptionPlan" | "passwordHash">>) {
    const u = store.users.find((x) => x.id === id);
    if (!u) return null;
    Object.assign(u, data);
    record("users", u);
    return u;
  },
  /** Re-create a user known only from their session token (another instance created them). */
  restore(u: User) {
    if (!store.users.some((x) => x.id === u.id)) store.users.push(u);
    return store.users.find((x) => x.id === u.id)!;
  },
};

// ───────────────────────────── Properties ─────────────────────────────
export const properties = {
  search: (params: SearchParams) => runSearch(store.properties, params),
  byId: (id: string) => store.properties.find((p) => p.id === id) ?? null,
  byIds: (ids: string[]) => ids.map((id) => store.properties.find((p) => p.id === id)).filter((p): p is Property => !!p),
  byOwner: (ownerId: string) =>
    store.properties.filter((p) => p.ownerId === ownerId).sort((a, b) => b.createdAt.localeCompare(a.createdAt)),
  all: () => store.properties,
  recent(city?: string, limit = 9) {
    return store.properties
      .filter((p) => p.status === "active" && (!city || p.city === city))
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .slice(0, limit);
  },
  /** Same BHK, same city, rent within ±30%. */
  similar(id: string, limit = 8) {
    const p = properties.byId(id);
    if (!p) return [];
    return store.properties
      .filter((o) => o.id !== p.id && o.status === "active" && o.city === p.city && o.bhkType === p.bhkType &&
        Math.abs(o.monthlyRent - p.monthlyRent) <= p.monthlyRent * 0.3)
      .sort((a, b) => haversineKm(a, p) - haversineKm(b, p))
      .slice(0, limit);
  },
  countBy(filter: (p: Property) => boolean) {
    return store.properties.filter((p) => p.status === "active" && filter(p)).length;
  },
  create(ownerId: string, data: Omit<Property, "id" | "ref" | "slug" | "ownerId" | "status" | "viewCount" | "enquiryCount" | "shortlistCount" | "isVerified" | "isBoosted" | "createdAt" | "updatedAt">): Property {
    const n = 1000 + store.properties.length + 1;
    const city = getCity(data.city);
    const loc = store.localities.find((l) => l.city === data.city && l.slug === data.locality);
    const p: Property = {
      ...data,
      id: `p${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36).padStart(2, "0")}`,
      ref: `FF-${n}-${Math.floor(Math.random() * 900 + 100)}`,
      ownerId,
      slug: slugify(`${bhkLabel(data.bhkType)} flat for rent in ${loc?.name ?? data.locality} ${city?.name ?? data.city}`),
      // New listings go live immediately and are queued for verification review.
      status: "active",
      viewCount: 0,
      enquiryCount: 0,
      shortlistCount: 0,
      isVerified: false,
      isBoosted: false,
      createdAt: nowIso(),
      updatedAt: nowIso(),
    };
    store.properties.push(p);
    sync.baseViews.set(p.id, 0);
    record("properties", p);
    const owner = users.byId(ownerId);
    if (owner && owner.role === "seeker") users.update(owner.id, { role: "both" });
    return p;
  },
  update(id: string, data: Partial<Property>) {
    const p = properties.byId(id);
    if (!p) return null;
    Object.assign(p, data, { updatedAt: nowIso() });
    record("properties", p);
    return p;
  },
  incrementViews(id: string) {
    const p = properties.byId(id);
    if (!p) return;
    p.viewCount++;
    if (kv) sync.views.set(id, (sync.views.get(id) ?? 0) + 1);
  },
  boost: (id: string) => properties.update(id, { isBoosted: true }),
  pendingReview: () => store.properties.filter((p) => p.status === "pending" || (!p.isVerified && p.status === "active")),
  reject(id: string, reason: string) {
    store.rejections.set(id, reason);
    record("rejections", { id, reason });
    return properties.update(id, { status: "rejected" });
  },
  rejectionReason: (id: string) => store.rejections.get(id) ?? null,
};

// ───────────────────────────── Localities ─────────────────────────────
export const localities = {
  byCity: (city: string) => store.localities.filter((l) => l.city === city),
  get: (city: string, slug: string) => store.localities.find((l) => l.city === city && l.slug === slug) ?? null,
  all: () => store.localities,
  stats(city: string, slug: string) {
    const listings = store.properties.filter((p) => p.status === "active" && p.city === city && p.locality === slug);
    const minRent = listings.length ? Math.min(...listings.map((p) => p.monthlyRent)) : 0;
    return { total: listings.length, minRent };
  },
  nearby(city: string, slug: string, limit = 4) {
    const l = localities.get(city, slug);
    if (!l) return [];
    return localities.byCity(city).filter((o) => o.slug !== slug).sort((a, b) => haversineKm(a, l) - haversineKm(b, l)).slice(0, limit);
  },
};

export const cities = { all: () => CITIES, get: getCity };

// ───────────────────────────── Shortlists ─────────────────────────────
export const shortlists = {
  ids: (userId: string) => store.shortlists.filter((s) => s.userId === userId).map((s) => s.propertyId),
  list(userId: string) {
    return store.shortlists
      .filter((s) => s.userId === userId)
      .map((s) => ({ addedAt: s.createdAt, property: properties.byId(s.propertyId) }))
      .filter((x): x is { addedAt: string; property: Property } => !!x.property);
  },
  add(userId: string, propertyId: string) {
    if (store.shortlists.some((s) => s.userId === userId && s.propertyId === propertyId)) return false;
    const s = { userId, propertyId, createdAt: nowIso() };
    store.shortlists.unshift(s);
    record("shortlists", s);
    const p = properties.byId(propertyId);
    if (p) properties.update(p.id, { shortlistCount: p.shortlistCount + 1 });
    return true;
  },
  remove(userId: string, propertyId: string) {
    const before = store.shortlists.length;
    store.shortlists = store.shortlists.filter((s) => !(s.userId === userId && s.propertyId === propertyId));
    const removed = store.shortlists.length < before;
    const p = properties.byId(propertyId);
    if (removed) recordDelete("shortlists", shortlistKey({ userId, propertyId }));
    if (removed && p) properties.update(p.id, { shortlistCount: Math.max(0, p.shortlistCount - 1) });
    return removed;
  },
};

// ───────────────────────────── Enquiries ─────────────────────────────
export const enquiries = {
  create(data: Pick<Enquiry, "seekerId" | "propertyId" | "message" | "channel"> & Partial<Pick<Enquiry, "visitDate" | "visitTime">>) {
    const p = properties.byId(data.propertyId);
    if (!p) return null;
    const existing = store.enquiries.find((e) => e.seekerId === data.seekerId && e.propertyId === data.propertyId);
    if (existing) {
      Object.assign(existing, { message: data.message || existing.message, channel: data.channel });
      if (data.visitDate) Object.assign(existing, { visitDate: data.visitDate, visitTime: data.visitTime ?? null, status: "visit_scheduled" });
      record("enquiries", existing);
      return existing;
    }
    const e: Enquiry = {
      id: uid("enq"), ownerId: p.ownerId, status: data.visitDate ? "visit_scheduled" : "sent",
      visitDate: data.visitDate ?? null, visitTime: data.visitTime ?? null, createdAt: nowIso(),
      seekerProfile: { occupation: "Working Professional", household: "—", budget: "—", moveIn: "Flexible" },
      ...data,
    };
    store.enquiries.unshift(e);
    record("enquiries", e);
    properties.update(p.id, { enquiryCount: p.enquiryCount + 1 });
    return e;
  },
  byId: (id: string) => store.enquiries.find((e) => e.id === id) ?? null,
  received: (ownerId: string) => store.enquiries.filter((e) => e.ownerId === ownerId),
  sent: (seekerId: string) => store.enquiries.filter((e) => e.seekerId === seekerId),
  all: () => store.enquiries,
  update(id: string, data: { status?: EnquiryStatus; visitDate?: string | null; visitTime?: string | null }) {
    const e = enquiries.byId(id);
    if (!e) return null;
    Object.assign(e, data);
    record("enquiries", e);
    return e;
  },
  remove(id: string) {
    store.enquiries = store.enquiries.filter((e) => e.id !== id);
    recordDelete("enquiries", id);
  },
};

// ───────────────────────────── Alerts ─────────────────────────────
export const alerts = {
  list: (userId: string) => store.alerts.filter((a) => a.userId === userId),
  byId: (id: string) => store.alerts.find((a) => a.id === id) ?? null,
  create(userId: string, data: Omit<SearchAlert, "id" | "userId" | "createdAt">) {
    const a: SearchAlert = { ...data, id: uid("alert"), userId, createdAt: nowIso() };
    store.alerts.unshift(a);
    record("alerts", a);
    return a;
  },
  update(id: string, data: Partial<SearchAlert>) {
    const a = alerts.byId(id);
    if (!a) return null;
    Object.assign(a, data);
    record("alerts", a);
    return a;
  },
  remove(id: string) {
    store.alerts = store.alerts.filter((a) => a.id !== id);
    recordDelete("alerts", id);
  },
  matches(a: SearchAlert) {
    return runSearch(store.properties, {
      city: a.city,
      bhk: a.bhkTypes.length ? a.bhkTypes : undefined,
      minRent: a.minBudget ?? undefined,
      maxRent: a.maxBudget ?? undefined,
      furnishing: a.furnishing.length ? a.furnishing : undefined,
      sort: "newest",
      perPage: 50,
    }).items.filter((p) => !a.localities.length || a.localities.includes(p.locality));
  },
};

// ───────────────────────────── Reviews ─────────────────────────────
export const reviews = {
  byLocality: (localityId: string) => store.reviews.filter((r) => r.localityId === localityId),
  create(data: Omit<Review, "id" | "createdAt">) {
    const r: Review = { ...data, id: uid("rev"), createdAt: nowIso() };
    store.reviews.unshift(r);
    record("reviews", r);
    return r;
  },
};

export const pgs = { byCity: (city: string) => store.pgs.filter((p) => p.city === city) };

export const flatmates = {
  byCity: (city: string) => store.flatmates.filter((f) => f.city === city),
  create(data: Omit<FlatmateProfile, "id" | "createdAt">) {
    const f: FlatmateProfile = { ...data, id: uid("fm"), createdAt: nowIso() };
    store.flatmates.unshift(f);
    record("flatmates", f);
    return f;
  },
};

// ───────────────────────────── Analytics ─────────────────────────────
export function adminStats() {
  const active = store.properties.filter((p) => p.status === "active");
  const byCity = CITIES.map((c) => ({ city: c.name, listings: active.filter((p) => p.city === c.slug).length }));
  return {
    totalUsers: 48230 + store.users.length,
    activeListings: active.length,
    monthlyEnquiries: 12840 + store.enquiries.length,
    revenue: 1842000,
    byCity,
    pending: store.properties.filter((p) => p.status === "pending").length,
  };
}
