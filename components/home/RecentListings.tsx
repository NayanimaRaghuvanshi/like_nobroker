"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Carousel } from "@/components/shared/Carousel";
import { PropertyCard } from "@/components/property/PropertyCard";
import { SkeletonCard } from "@/components/shared/SkeletonCard";
import { useCityName } from "./CitySwitcher";
import type { Property } from "@/lib/types";

export function RecentListings({ initialCity, initial }: { initialCity: string; initial: Property[] }) {
  const { city, name } = useCityName();
  const [items, setItems] = useState(initial);
  const [shownCity, setShownCity] = useState(initialCity);
  useEffect(() => {
    if (city === shownCity) return;
    let live = true;
    fetch(`/api/properties?city=${city}&sort=newest&perPage=9`).then((r) => r.json()).then((d) => {
      if (live) { setItems(d.items); setShownCity(city); }
    });
    return () => { live = false; };
  }, [city, shownCity]);
  const loading = city !== shownCity;
  return (
    <section className="bg-bg py-16" aria-labelledby="recent-h">
      <div className="container-ff">
        <div className="flex items-end justify-between gap-4">
          <h2 id="recent-h">Recently Added in {name}</h2>
          <Link href={`/flats-for-rent/${city}?sort=newest`} className="hidden shrink-0 font-medium text-primary hover:underline md:block">View All New Listings →</Link>
        </div>
        <div className="mt-8">
          {loading ? (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{[0, 1, 2].map((i) => <SkeletonCard key={i} />)}</div>
          ) : (
            <Carousel label="Recently added listings">{items.map((p) => <PropertyCard key={p.id} p={p} />)}</Carousel>
          )}
        </div>
        <Link href={`/flats-for-rent/${city}?sort=newest`} className="mt-4 inline-block font-medium text-primary hover:underline md:hidden">View All New Listings →</Link>
      </div>
    </section>
  );
}
