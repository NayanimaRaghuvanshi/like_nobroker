import { notFound, permanentRedirect } from "next/navigation";
import { properties, syncDb } from "@/lib/db";
import { idFromPropertyParam, propertyUrl } from "@/lib/utils";

// Runs outside the loading boundary: real 404 for missing listings, 308 to the canonical slug.
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ slug: string }> }) {
  await syncDb();
  const { slug } = await params;
  const p = properties.byId(idFromPropertyParam(slug));
  if (!p || p.status === "rejected") notFound();
  if (slug !== `${p.slug}-${p.id}`) permanentRedirect(propertyUrl(p));
  return children;
}
