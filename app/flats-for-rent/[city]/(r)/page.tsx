import type { Metadata } from "next";
import { SearchPage, searchMetadata } from "@/components/search/SearchPage";

type Props = { params: Promise<{ city: string }>; searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  return searchMetadata((await params).city, undefined, await searchParams);
}

export default async function Page({ params, searchParams }: Props) {
  return <SearchPage citySlug={(await params).city} searchParams={await searchParams} />;
}
