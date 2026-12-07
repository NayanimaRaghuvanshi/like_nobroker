"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPin } from "lucide-react";
import { PhotoCarousel } from "./PhotoCarousel";
import { ShortlistButton } from "./ShortlistButton";
import { Badge } from "@/components/shared/Badge";
import { bhkLabel, furnishingLabel, propertyTypeLabel } from "@/lib/constants";
import type { Property } from "@/lib/types";
import { cn, formatINR, formatNumber, isNew, propertyUrl, timeAgo, titleCase } from "@/lib/utils";
import { useContactOwner } from "./useContactOwner";
import { useShortlistStore } from "@/store/useShortlistStore";

/** Vertical card for grids and carousels. */
export function PropertyCard({ p, eager, compare, className }: { p: Property; eager?: boolean; compare?: boolean; className?: string }) {
  const router = useRouter();
  const href = propertyUrl(p);
  const { whatsapp } = useContactOwner(p);
  const inCompare = useShortlistStore((s) => s.compare.includes(p.id));
  const toggleCompare = useShortlistStore((s) => s.toggleCompare);
  const title = `${bhkLabel(p.bhkType)} ${propertyTypeLabel(p.propertyType)} in ${titleCase(p.locality)}`;

  return (
    <article
      onClick={() => router.push(href)}
      className={cn("card card-lift group flex cursor-pointer flex-col overflow-hidden", className)}
    >
      <div className="relative">
        <PhotoCarousel photos={p.photos} alt={title} eager={eager} className="h-48 w-full" />
        <div className="absolute right-2 top-2 flex gap-1.5">
          {p.isBoosted && <span className="flex h-9 items-center rounded-full bg-accent px-2.5 text-xs font-semibold text-white shadow-sm" title="Featured">⚡</span>}
          <ShortlistButton id={p.id} />
        </div>
        {isNew(p.createdAt) && <Badge variant="new" className="absolute left-2 top-2 bg-primary text-white">New</Badge>}
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="text-lg font-bold tabular-nums text-primary">{formatINR(p.monthlyRent)}<span className="text-sm font-medium text-text-secondary">/mo</span></div>
        <Link href={href} onClick={(e) => e.stopPropagation()} className="mt-0.5 text-sm font-medium hover:text-primary">
          <h3 className="font-sans text-sm font-medium lg:text-sm">{bhkLabel(p.bhkType)} • {formatNumber(p.builtUpArea)} sqft</h3>
        </Link>
        <div className="text-xs text-text-secondary">{furnishingLabel(p.furnishing)} • {propertyTypeLabel(p.propertyType)}</div>
        <div className="mt-1.5 flex items-center gap-1 text-sm"><MapPin className="h-3.5 w-3.5 shrink-0 text-text-muted" /><span className="truncate">{titleCase(p.locality)}{p.societyName ? `, ${p.societyName}` : ""}</span></div>
        <div className="mt-2 flex items-center gap-2">
          {p.isVerified && <Badge variant="verified">Verified</Badge>}
          <span className="text-xs text-text-muted">{timeAgo(p.createdAt)}</span>
          {compare && (
            <label onClick={(e) => e.stopPropagation()} className="ml-auto flex cursor-pointer items-center gap-1 text-xs font-medium text-text-secondary">
              <input type="checkbox" checked={inCompare} onChange={() => toggleCompare(p.id)} className="accent-primary" /> ⚖ Compare
            </label>
          )}
        </div>
        <button onClick={(e) => { e.stopPropagation(); whatsapp(); }} className="btn-primary btn-sm mt-4 w-full">Contact Owner</button>
      </div>
    </article>
  );
}
