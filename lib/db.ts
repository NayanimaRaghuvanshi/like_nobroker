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
  otps: Map<string, { code: string; expires: number; attempts: number }>;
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
    otps: new Map(),
    rejections: new Map(),
  };
}

// Survive Next.js dev hot reloads.
const g = globalThis as unknown as { __ffStore?: Store };
const store = (g.__ffStore ??= createStore());

const nowIso = () => new Date().toISOString();
const uid = (prefix: string) => `${prefix}-${crypto.randomUUID()}`;

// ───────────────────────────── Users ─────────────────────────────
export const users = {
  byId: (id: string) => store.users.find((u) => u.id === id) ?? null,
  byPhone: (phone: string) => store.users.find((u) => u.phone === phone) ?? null,
  all: () => store.users,
  create(phone: string): User {
    const u: User = {
      id: uid("u"), phone, name: null, email: null, role: "seeker", phoneVerified: true,
      avatarUrl: null, subscriptionPlan: "free", createdAt: nowIso(),
    };
    store.users.push(u);
    return u;
  },
  update(id: string, data: Partial<Pick<User, "name" | "email" | "role" | "subscriptionPlan">>) {
    const u = store.users.find((x) => x.id === id);
    if (!u) return null;
    Object.assign(u, data);
    return u;
  },
};

// ───────────────────────────── OTP ─────────────────────────────
export const otps = {
  set(phone: string, code: string, ttlMs = 5 * 60 * 1000) {
    store.otps.set(phone, { code, expires: Date.now() + ttlMs, attempts: 0 });
  },
  verify(phone: string, code: string): "ok" | "expired" | "invalid" | "locked" {
    const rec = store.otps.get(phone);
    if (!rec || rec.expires < Date.now()) return "expired";
    if (rec.attempts >= 5) return "locked";
    if (rec.code !== code) {
      rec.attempts++;
      return "invalid";
    }
    store.otps.delete(phone);
    return "ok";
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
      id: `p${n}${Math.floor(Math.random() * 90 + 10)}`,
      ref: `FF-${n}`,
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
    const owner = users.byId(ownerId);
    if (owner && owner.role === "seeker") owner.role = "both";
    return p;
  },
  update(id: string, data: Partial<Property>) {
    const p = properties.byId(id);
    if (!p) return null;
    Object.assign(p, data, { updatedAt: nowIso() });
    return p;
  },
  incrementViews(id: string) {
    const p = properties.byId(id);
    if (p) p.viewCount++;
  },
  boost: (id: string) => properties.update(id, { isBoosted: true }),
  pendingReview: () => store.properties.filter((p) => p.status === "pending" || (!p.isVerified && p.status === "active")),
  reject(id: string, reason: string) {
    store.rejections.set(id, reason);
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
    store.shortlists.unshift({ userId, propertyId, createdAt: nowIso() });
    const p = properties.byId(propertyId);
    if (p) p.shortlistCount++;
    return true;
  },
  remove(userId: string, propertyId: string) {
    const before = store.shortlists.length;
    store.shortlists = store.shortlists.filter((s) => !(s.userId === userId && s.propertyId === propertyId));
    const removed = store.shortlists.length < before;
    const p = properties.byId(propertyId);
    if (removed && p) p.shortlistCount = Math.max(0, p.shortlistCount - 1);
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
      return existing;
    }
    const e: Enquiry = {
      id: uid("enq"), ownerId: p.ownerId, status: data.visitDate ? "visit_scheduled" : "sent",
      visitDate: data.visitDate ?? null, visitTime: data.visitTime ?? null, createdAt: nowIso(),
      seekerProfile: { occupation: "Working Professional", household: "—", budget: "—", moveIn: "Flexible" },
      ...data,
    };
    store.enquiries.unshift(e);
    p.enquiryCount++;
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
    return e;
  },
  remove(id: string) {
    store.enquiries = store.enquiries.filter((e) => e.id !== id);
  },
};

// ───────────────────────────── Alerts ─────────────────────────────
export const alerts = {
  list: (userId: string) => store.alerts.filter((a) => a.userId === userId),
  byId: (id: string) => store.alerts.find((a) => a.id === id) ?? null,
  create(userId: string, data: Omit<SearchAlert, "id" | "userId" | "createdAt">) {
    const a: SearchAlert = { ...data, id: uid("alert"), userId, createdAt: nowIso() };
    store.alerts.unshift(a);
    return a;
  },
  update(id: string, data: Partial<SearchAlert>) {
    const a = alerts.byId(id);
    if (!a) return null;
    Object.assign(a, data);
    return a;
  },
  remove(id: string) {
    store.alerts = store.alerts.filter((a) => a.id !== id);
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
    return r;
  },
};

export const pgs = { byCity: (city: string) => store.pgs.filter((p) => p.city === city) };

export const flatmates = {
  byCity: (city: string) => store.flatmates.filter((f) => f.city === city),
  create(data: Omit<FlatmateProfile, "id" | "createdAt">) {
    const f: FlatmateProfile = { ...data, id: uid("fm"), createdAt: nowIso() };
    store.flatmates.unshift(f);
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
