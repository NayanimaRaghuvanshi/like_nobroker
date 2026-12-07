import type { Metadata } from "next";
import { SearchPage, SeoContent, searchMetadata } from "@/components/search/SearchPage";

type Props = { params: Promise<{ city: string; locality: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const { city, locality } = await params;
  return searchMetadata(city, locality, await searchParams);
}

export default async function Page({ params, searchParams }: Props) {
  const { city, locality } = await params;
  return (
    <>
      <SearchPage citySlug={city} localitySlug={locality} searchParams={await searchParams} />
      <SeoContent citySlug={city} localitySlug={locality} />
    </>
  );
}
