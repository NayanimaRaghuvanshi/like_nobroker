"use client";
import Link from "next/link";
import { CalendarClock, CalendarDays, Check, Phone, X } from "lucide-react";
import { EmptyState } from "@/components/shared/EmptyState";
import { SocialIcon } from "@/components/shared/Social";
import { Badge } from "@/components/shared/Badge";
import { bhkLabel } from "@/lib/constants";
import type { Enquiry } from "@/lib/types";
import { propertyUrl, titleCase } from "@/lib/utils";
import { waLink } from "@/lib/whatsapp";
import type { OwnerEnquiry } from "./EnquiryCard";

/** Local YYYY-MM-DD (not UTC), so "today" matches the owner's calendar. */
export const localDay = (d = new Date()) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const slotLabel = (t: string | null) => {
  if (!t) return "Time not set";
  const h = Number(t.slice(0, 2));
  const fmt = (x: number) => `${x % 12 || 12} ${x < 12 || x === 24 ? "AM" : "PM"}`;
  return `${fmt(h)} – ${fmt(h + 1)}`;
};

const dayLabel = (iso: string) => {
  const today = localDay();
  const tomorrow = localDay(new Date(Date.now() + 86400000));
  const d = new Date(`${iso}T00:00:00`);
  const pretty = d.toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long" });
  return iso === today ? `Today · ${pretty}` : iso === tomorrow ? `Tomorrow · ${pretty}` : pretty;
};

/** All visit requests for the owner's listings, grouped by day: upcoming first, then past. */
export function VisitSchedule({ enquiries, onStatus, onReschedule }: {
  enquiries: OwnerEnquiry[];
  onStatus: (e: OwnerEnquiry, s: Enquiry["status"]) => void;
  onReschedule: (e: OwnerEnquiry) => void;
}) {
  const visits = enquiries
    .filter((e) => e.visitDate && e.status !== "declined")
    .sort((a, b) => `${a.visitDate}${a.visitTime}`.localeCompare(`${b.visitDate}${b.visitTime}`));
  const today = localDay();
  const upcoming = visits.filter((e) => e.visitDate! >= today && e.status !== "closed");
  const past = visits.filter((e) => e.visitDate! < today || e.status === "closed").reverse();

  if (!visits.length) {
    return (
      <EmptyState
        illustration="inbox"
        title="No visits scheduled yet"
        description="When a tenant picks a date and time on one of your listings, the visit shows up here. (Tip: requests can't be made on your own listing. Test with a second account.)"
      />
    );
  }

  const groups = (list: OwnerEnquiry[]) =>
    list.reduce<Record<string, OwnerEnquiry[]>>((acc, e) => ((acc[e.visitDate!] ??= []).push(e), acc), {});

  const Row = ({ e, done }: { e: OwnerEnquiry; done?: boolean }) => {
    const p = e.property;
    const name = e.seeker?.name ?? "A tenant";
    const phone = e.seeker?.phone ?? "";
    const title = p ? `${bhkLabel(p.bhkType)} in ${titleCase(p.locality.replace(/-/g, " "))}` : "Your property";
    return (
      <div className="card flex flex-col gap-3 p-4 md:flex-row md:items-center">
        <div className="flex w-full shrink-0 items-center gap-2 text-primary md:w-36">
          <CalendarClock className="h-5 w-5" />
          <span className="font-semibold">{slotLabel(e.visitTime)}</span>
        </div>
        <div className="min-w-0 flex-1">
          <div className="font-semibold">{name}{phone && <span className="ml-2 text-sm font-normal text-text-secondary">+91 {phone}</span>}</div>
          <div className="text-sm text-text-secondary">
            {p ? <Link href={propertyUrl(p)} className="hover:text-primary hover:underline">{title}</Link> : title}
            {e.message && <span className="block truncate text-xs text-text-muted">“{e.message}”</span>}
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {e.status === "responded" && <Badge variant="active" icon={false}>Confirmed</Badge>}
          {e.status === "closed" && <Badge variant="neutral" icon={false}>Done</Badge>}
          {phone && <a href={`tel:+91${phone}`} className="btn-ghost btn-sm border border-border"><Phone className="h-4 w-4" /> Call</a>}
          {phone && (
            <a href={waLink(phone, `Hi ${name}, about your visit to ${title} on ${e.visitDate} (${slotLabel(e.visitTime)}).`)} target="_blank" rel="noopener noreferrer" className="btn-sm btn border border-success/30 text-success hover:bg-success-light">
              <SocialIcon name="WhatsApp" className="h-4 w-4" /> WhatsApp
            </a>
          )}
          {!done && (
            <>
              {e.status !== "responded" && <button onClick={() => onStatus(e, "responded")} className="btn-sm btn border border-primary/30 text-primary hover:bg-primary-light"><Check className="h-4 w-4" /> Confirm</button>}
              <button onClick={() => onReschedule(e)} className="btn-ghost btn-sm border border-border"><CalendarDays className="h-4 w-4" /> Reschedule</button>
              <button onClick={() => onStatus(e, "declined")} className="btn-ghost btn-sm text-error" aria-label="Cancel visit"><X className="h-4 w-4" /> Cancel</button>
            </>
          )}
          {done && e.status !== "closed" && <button onClick={() => onStatus(e, "closed")} className="btn-ghost btn-sm border border-border"><Check className="h-4 w-4" /> Mark done</button>}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-6">
      <section>
        <h2 className="mb-3 text-lg">Upcoming visits <span className="text-sm font-normal text-text-secondary">({upcoming.length})</span></h2>
        {upcoming.length === 0 ? (
          <p className="rounded-xl border border-border bg-surface p-6 text-center text-sm text-text-secondary">No upcoming visits.</p>
        ) : (
          Object.entries(groups(upcoming)).map(([day, list]) => (
            <div key={day} className="mb-4">
              <div className="mb-2 text-sm font-semibold text-text-secondary">{dayLabel(day)}</div>
              <div className="space-y-2">{list.map((e) => <Row key={e.id} e={e} />)}</div>
            </div>
          ))
        )}
      </section>
      {past.length > 0 && (
        <section>
          <h2 className="mb-3 text-lg text-text-secondary">Past visits</h2>
          <div className="space-y-2 opacity-80">{past.map((e) => <Row key={e.id} e={e} done />)}</div>
        </section>
      )}
    </div>
  );
}
