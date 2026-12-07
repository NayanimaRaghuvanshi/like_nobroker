import type { MetadataRoute } from "next";
import { localities, properties, syncDb } from "@/lib/db";
import { CITIES } from "@/lib/data/geo";
import { POSTS } from "@/lib/data/blog";
import { SITE_URL } from "@/lib/constants";
import { propertyUrl } from "@/lib/utils";

export const revalidate = 86400; // regenerated daily

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  await syncDb();
  const now = new Date();
  const u = (path: string, priority = 0.6, changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"] = "daily") => ({ url: `${SITE_URL}${path}`, lastModified: now, changeFrequency, priority });
  return [
    u("/", 1),
    u("/flats-for-rent", 0.9),
    u("/pricing/owners", 0.5, "monthly"),
    u("/pricing/seekers", 0.5, "monthly"),
    u("/blog", 0.5, "weekly"),
    ...POSTS.map((p) => u(`/blog/${p.slug}`, 0.4, "monthly")),
    ...CITIES.flatMap((c) => [u(`/flats-for-rent/${c.slug}`, 0.9), u(`/pg-hostel/${c.slug}`, 0.6), u(`/flatmates/${c.slug}`, 0.5)]),
    ...localities.all().flatMap((l) => [
      u(`/flats-for-rent/${l.city}/${l.slug}`, 0.8),
      u(`/locality/${l.city}/${l.slug}`, 0.7, "weekly"),
      ...["1bhk", "2bhk", "3bhk"].map((b) => u(`/${b}-flats-for-rent-in-${l.slug}-${l.city}`, 0.7)),
    ]),
    ...properties.all().filter((p) => p.status === "active").map((p) => ({ url: `${SITE_URL}${propertyUrl(p)}`, lastModified: new Date(p.updatedAt), changeFrequency: "weekly" as const, priority: 0.6 })),
  ];
}
