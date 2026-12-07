"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { CalendarDays, MapPin } from "lucide-react";
import { PhotoCarousel } from "./PhotoCarousel";
import { ShortlistButton } from "./ShortlistButton";
import { ShareButton } from "./ShareButton";
import { useContactOwner } from "./useContactOwner";
import { Badge } from "@/components/shared/Badge";
import { SocialIcon } from "@/components/shared/Social";
import { ScheduleVisitModal } from "@/components/dashboard/ScheduleVisitModal";
import { bhkLabel, facingLabel, furnishingLabel, propertyTypeLabel } from "@/lib/constants";
import type { Property } from "@/lib/types";
import { floorLabel, formatINR, formatINRShort, formatNumber, isNew, propertyUrl, timeAgoLong, titleCase } from "@/lib/utils";

export function PropertyCardHorizontal({ p, eager }: { p: Property; eager?: boolean }) {
  const router = useRouter();
  const href = propertyUrl(p);
  const contact = useContactOwner(p);
  const [visit, setVisit] = useState(false);
  const title = `${bhkLabel(p.bhkType)} ${propertyTypeLabel(p.propertyType)} in ${titleCase(p.locality)}`;

  return (
    <article onClick={() => router.push(href)} className="card group relative flex cursor-pointer flex-col overflow-hidden md:flex-row md:p-3">
      <PhotoCarousel photos={p.photos} alt={title} eager={eager} className="h-52 w-full shrink-0 md:h-[180px] md:w-[240px] md:rounded-lg" />
      <div className="flex min-w-0 flex-1 flex-col p-4 md:py-1 md:pl-5 md:pr-1">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xl font-bold tabular-nums text-primary">{formatINR(p.monthlyRent)}<span className="text-sm font-medium text-text-secondary">/month</span></span>
            {p.isVerified && <Badge variant="verified">Verified</Badge>}
            {p.isBoosted && <Badge variant="boosted">Featured</Badge>}
            {isNew(p.createdAt) && <Badge variant="new">New</Badge>}
          </div>
          <div className="flex shrink-0 gap-1.5">
            <ShortlistButton id={p.id} className="border border-border" />
            <ShareButton url={href} title={title} className="border border-border" />
          </div>
        </div>
        <Link href={href} onClick={(e) => e.stopPropagation()} className="mt-1 font-medium text-text-primary hover:text-primary">
          <h2 className="font-sans text-[15px] font-medium leading-6 lg:text-base">
            {bhkLabel(p.bhkType)} {propertyTypeLabel(p.propertyType)} • {formatNumber(p.builtUpArea)} sq.ft • {floorLabel(p.floorNumber)}
          </h2>
        </Link>
        <div className="text-sm text-text-secondary">{furnishingLabel(p.furnishing)} • {facingLabel(p.facing)} Facing</div>
        <div className="mt-1.5 flex items-center gap-1 text-sm"><MapPin className="h-3.5 w-3.5 shrink-0 text-text-muted" /><span className="truncate">{titleCase(p.locality)}{p.societyName ? `, ${p.societyName}` : ""}</span></div>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-text-muted">
          <span>🏢 Maint: {p.maintenanceIncluded || !p.maintenance ? "Included" : formatINRShort(p.maintenance)}</span>
          <span>🔑 {p.availableImmediately ? "Immediate" : `From ${new Date(p.availableFrom!).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}`}</span>
          <span>📅 {timeAgoLong(p.createdAt)}</span>
        </div>
        <div className="mt-auto flex gap-2 pt-4">
          <button onClick={(e) => { e.stopPropagation(); contact.whatsapp(); }} className="btn btn-sm bg-[#25D366] px-4 text-white hover:bg-[#1ebe5b]">
            <SocialIcon name="WhatsApp" className="h-4 w-4" /> WhatsApp
          </button>
          <button onClick={(e) => { e.stopPropagation(); contact.requireAuth(() => setVisit(true)); }} className="btn-ghost btn-sm border border-primary/20">
            <CalendarDays className="h-4 w-4" /> Schedule Visit
          </button>
        </div>
      </div>
      <div onClick={(e) => e.stopPropagation()}>
        <ScheduleVisitModal open={visit} onClose={() => setVisit(false)} onConfirm={contact.scheduleVisit} />
      </div>
    </article>
  );
}
