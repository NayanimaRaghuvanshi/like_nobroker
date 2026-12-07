import type { Metadata } from "next";
import { SearchPage, searchMetadata } from "@/components/search/SearchPage";

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> };

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  return searchMetadata(undefined, undefined, await searchParams);
}

export default async function Page({ searchParams }: Props) {
  return <SearchPage searchParams={await searchParams} />;
}
