"use client";
import Link from "next/link";
import { BarChart3, Pencil, Power, Zap } from "lucide-react";
import { SmartImage } from "@/components/shared/SmartImage";
import { Badge, StatusBadge } from "@/components/shared/Badge";
import { bhkLabel } from "@/lib/constants";
import type { Property } from "@/lib/types";
import { formatDate, formatINR, propertyUrl, titleCase } from "@/lib/utils";

export function ListingCard({ p, onEdit, onToggle, onBoost, onAnalytics, onRented }: {
  p: Property; onEdit: () => void; onToggle: () => void; onBoost: () => void; onAnalytics: () => void; onRented: () => void;
}) {
  return (
    <article className="card p-4">
      <div className="flex gap-4">
        <Link href={propertyUrl(p)} className="shrink-0"><SmartImage src={p.photos[0]?.url} alt="" className="h-20 w-20 rounded-lg" /></Link>
        <div className="min-w-0 flex-1">
          <Link href={propertyUrl(p)} className="font-semibold hover:text-primary">{bhkLabel(p.bhkType)}, {titleCase(p.locality)}{p.societyName ? ` · ${p.societyName}` : ""}</Link>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="font-semibold tabular-nums text-primary">{formatINR(p.monthlyRent)}/mo</span>
            {p.isVerified && <Badge variant="verified">Verified</Badge>}
            {p.isBoosted && <Badge variant="boosted">Boosted</Badge>}
            <StatusBadge status={p.status} />
          </div>
          <div className="mt-1 text-sm text-text-secondary">{p.viewCount} views • {p.enquiryCount} enquiries • {p.shortlistCount} saves</div>
          <div className="text-xs text-text-muted">Posted: {formatDate(p.createdAt)} · Ref {p.ref}</div>
        </div>
      </div>
      <div className="mt-3 flex flex-wrap gap-1 border-t border-border pt-3">
        <button onClick={onEdit} className="btn-ghost btn-sm"><Pencil className="h-4 w-4" /> Edit</button>
        {p.status !== "rejected" && p.status !== "pending" && (
          <button onClick={onToggle} className="btn-ghost btn-sm"><Power className="h-4 w-4" /> {p.status === "active" ? "Deactivate" : "Activate"}</button>
        )}
        {p.status === "active" && <button onClick={onRented} className="btn-ghost btn-sm">✅ Mark Rented</button>}
        {p.status === "active" && !p.isBoosted && <button onClick={onBoost} className="btn-ghost btn-sm text-accent-hover hover:bg-accent-light"><Zap className="h-4 w-4" /> ⚡ Boost</button>}
        <button onClick={onAnalytics} className="btn-ghost btn-sm"><BarChart3 className="h-4 w-4" /> 📊 Analytics</button>
      </div>
    </article>
  );
}
