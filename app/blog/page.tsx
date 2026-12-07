import type { Metadata } from "next";
import Link from "next/link";
import { SmartImage } from "@/components/shared/SmartImage";
import { POSTS } from "@/lib/data/blog";
import { formatDate } from "@/lib/utils";

export const metadata: Metadata = { title: "Blog — Renting Guides, Locality Insights & Owner Tips", description: "Guides for tenants and owners: rent budgeting, agreements, locality comparisons and more." };

export default function Page() {
  return (
    <div className="container-ff section">
      <h1>FlatFinder Blog</h1>
      <p className="mt-2 text-text-secondary">Guides for tenants and owners renting the smarter way.</p>
      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {POSTS.map((p) => (
          <Link key={p.slug} href={`/blog/${p.slug}`} className="card card-lift overflow-hidden">
            <SmartImage src={p.image} alt="" className="h-52 w-full" />
            <div className="p-5">
              <div className="caption">{p.category} • {formatDate(p.date)} • {p.readMins} min read</div>
              <h2 className="mt-2 text-xl lg:text-xl">{p.title}</h2>
              <p className="mt-2 text-sm text-text-secondary">{p.excerpt}</p>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
