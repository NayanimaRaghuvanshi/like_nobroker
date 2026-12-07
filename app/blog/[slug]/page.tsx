import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SmartImage } from "@/components/shared/SmartImage";
import { POSTS } from "@/lib/data/blog";
import { formatDate } from "@/lib/utils";

type Props = { params: Promise<{ slug: string }> };

export function generateStaticParams() { return POSTS.map((p) => ({ slug: p.slug })); }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const p = POSTS.find((x) => x.slug === slug);
  return p ? { title: p.title, description: p.excerpt, openGraph: { images: [p.image], type: "article" } } : {};
}

export default async function Page({ params }: Props) {
  const { slug } = await params;
  const p = POSTS.find((x) => x.slug === slug);
  if (!p) notFound();
  return (
    <article className="mx-auto max-w-3xl px-4 py-12">
      <Link href="/blog" className="text-sm font-medium text-primary">← All articles</Link>
      <div className="caption mt-6">{p.category} • {formatDate(p.date)} • {p.readMins} min read</div>
      <h1 className="mt-2">{p.title}</h1>
      <SmartImage src={p.image} alt="" eager className="mt-8 aspect-[16/9] w-full rounded-xl" />
      <div className="mt-8 space-y-5 text-[17px] leading-8 text-text-secondary">{p.body.map((para, i) => <p key={i}>{para}</p>)}</div>
      <div className="mt-12 rounded-xl bg-primary-light p-6 text-center">
        <div className="font-heading text-xl font-semibold">Ready to find your next home?</div>
        <Link href="/flats-for-rent" className="btn-primary mt-4">Search Flats — Zero Brokerage</Link>
      </div>
    </article>
  );
}
