import { clsx, type ClassValue } from "clsx";

export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}

const inr = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** ₹18,000 — Indian digit grouping (₹1,00,000). */
export function formatINR(n: number) {
  return `₹${inr.format(Math.round(n))}`;
}

/** ₹18K / ₹1.2L — short label for map markers and chips. */
export function formatINRShort(n: number) {
  if (n >= 100000) return `₹${+(n / 100000).toFixed(1)}L`;
  if (n >= 1000) return `₹${+(n / 1000).toFixed(n % 1000 === 0 ? 0 : 1)}K`;
  return `₹${n}`;
}

export function formatNumber(n: number) {
  return inr.format(n);
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/[\s_-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export function titleCase(slug: string) {
  return slug
    .split("-")
    .map((w) => (w.length <= 3 && /\d/.test(w) ? w.toUpperCase() : w.charAt(0).toUpperCase() + w.slice(1)))
    .join(" ");
}

export function timeAgo(iso: string, now = Date.now()) {
  const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  const mo = Math.floor(d / 30);
  return mo < 12 ? `${mo}mo ago` : `${Math.floor(mo / 12)}y ago`;
}

export function timeAgoLong(iso: string) {
  const short = timeAgo(iso);
  return short
    .replace(/(\d+)m ago/, (_, n) => `${n} minute${n === "1" ? "" : "s"} ago`)
    .replace(/(\d+)h ago/, (_, n) => `${n} hour${n === "1" ? "" : "s"} ago`)
    .replace(/(\d+)d ago/, (_, n) => `${n} day${n === "1" ? "" : "s"} ago`)
    .replace(/(\d+)mo ago/, (_, n) => `${n} month${n === "1" ? "" : "s"} ago`);
}

export function isNew(iso: string) {
  return Date.now() - new Date(iso).getTime() < 24 * 3600 * 1000;
}

export function formatDate(iso: string, opts: Intl.DateTimeFormatOptions = { day: "numeric", month: "short", year: "numeric" }) {
  return new Date(iso).toLocaleDateString("en-IN", opts);
}

export function maskPhone(phone: string) {
  const d = phone.replace(/\D/g, "").slice(-10);
  return `+91 ${d.slice(0, 2)}XXX XX${d.slice(7)}`;
}

export function formatPhone(phone: string) {
  const d = phone.replace(/\D/g, "").slice(-10);
  return `+91 ${d.slice(0, 5)} ${d.slice(5)}`;
}

/** Seeded PRNG so demo data is identical on server and client. */
export function mulberry32(seed: number) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function debounce<A extends unknown[]>(fn: (...args: A) => void, ms: number) {
  let t: ReturnType<typeof setTimeout> | undefined;
  return (...args: A) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), ms);
  };
}

export function propertyUrl(p: { slug: string; id: string }) {
  return `/property/${p.slug}-${p.id}`;
}

/** Property ids are the trailing `p<digits>` / uuid segment of `/property/[slug]-[id]`. */
export function idFromPropertyParam(param: string) {
  const m = param.match(/-(p[0-9a-z]+|[0-9a-f]{8}-[0-9a-f-]{27})$/i);
  return m ? m[1] : param;
}

export function haversineKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }) {
  const R = 6371;
  const dLat = ((b.lat - a.lat) * Math.PI) / 180;
  const dLng = ((b.lng - a.lng) * Math.PI) / 180;
  const s =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((a.lat * Math.PI) / 180) * Math.cos((b.lat * Math.PI) / 180) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(s));
}

export function ordinal(n: number) {
  const mod100 = n % 100;
  if (mod100 >= 11 && mod100 <= 13) return `${n}th`;
  return `${n}${({ 1: "st", 2: "nd", 3: "rd" } as Record<number, string>)[n % 10] ?? "th"}`;
}

/** "Ground Floor" / "5th Floor". */
export function floorLabel(n: number, total?: number) {
  const base = n === 0 ? "Ground Floor" : `${ordinal(n)} Floor`;
  return total ? `${base} of ${total}` : base;
}
