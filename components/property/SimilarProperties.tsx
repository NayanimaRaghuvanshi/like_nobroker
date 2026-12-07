import Link from "next/link";
import { Carousel } from "@/components/shared/Carousel";
import { PropertyCard } from "./PropertyCard";
import type { Property } from "@/lib/types";

export function SimilarProperties({ items, moreHref }: { items: Property[]; moreHref: string }) {
  if (!items.length) return null;
  return (
    <section aria-labelledby="sim-h">
      <div className="mb-4 flex items-end justify-between">
        <h2 id="sim-h" className="text-lg lg:text-xl">Similar Properties</h2>
        <Link href={moreHref} className="text-sm font-medium text-primary hover:underline">View More Similar Properties →</Link>
      </div>
      <Carousel itemClassName="w-[83%] md:w-[48%] 2xl:w-[calc(33.333%-11px)]" label="Similar properties">
        {items.map((p) => <PropertyCard key={p.id} p={p} />)}
      </Carousel>
    </section>
  );
}
