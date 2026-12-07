"use client";
import Link from "next/link";
import { CitySwitcher, useCityName } from "./CitySwitcher";
import { SmartImage } from "@/components/shared/SmartImage";
import { formatINRShort } from "@/lib/utils";

export interface LocalityCardData { city: string; slug: string; name: string; image: string; count: number; from: number }

export function PopularLocalities({ data }: { data: LocalityCardData[] }) {
  const { city, name } = useCityName();
  const list = data.filter((l) => l.city === city).slice(0, 8);
  return (
    <section className="bg-bg py-16" aria-labelledby="loc-heading">
      <div className="container-ff">
        <h2 id="loc-heading" className="flex flex-wrap items-baseline gap-x-2">Popular Localities in <CitySwitcher /></h2>
        <div className="-mx-4 mt-8 flex snap-x gap-4 overflow-x-auto px-4 pb-2 no-scrollbar md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 xl:grid-cols-4">
          {list.map((l) => (
            <Link key={l.slug} href={`/flats-for-rent/${l.city}/${l.slug}`} className="group relative h-40 w-64 shrink-0 snap-start overflow-hidden rounded-xl shadow-sm transition-shadow hover:shadow-md md:w-auto">
              <SmartImage src={l.image} alt={`${l.name}, ${name}`} className="h-40 w-full transition-transform duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/20 to-transparent" />
              <div className="absolute bottom-0 p-4 text-white">
                <div className="font-semibold">{l.name}</div>
                <div className="text-sm text-white/80">{l.count}+ flats • From {formatINRShort(l.from)}</div>
              </div>
            </Link>
          ))}
        </div>
        <Link href={`/flats-for-rent/${city}`} className="mt-6 inline-block font-medium text-primary hover:underline">Explore All Localities →</Link>
      </div>
    </section>
  );
}
