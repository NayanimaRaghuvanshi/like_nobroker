import { notFound } from "next/navigation";
import { parseSeoSlug } from "@/lib/seo";

// Validates outside the loading boundary so unknown slugs return a real 404.
export default async function Layout({ children, params }: { children: React.ReactNode; params: Promise<{ seo: string }> }) {
  if (!parseSeoSlug((await params).seo)) notFound();
  return children;
}
