"use client";
import { CalendarDays, Phone, X } from "lucide-react";
import { SocialIcon } from "@/components/shared/Social";
import { Badge } from "@/components/shared/Badge";
import { bhkLabel } from "@/lib/constants";
import type { Enquiry, Property } from "@/lib/types";
import { maskPhone, titleCase } from "@/lib/utils";
import { waLink } from "@/lib/whatsapp";

export type OwnerEnquiry = Enquiry & { property: Property | null; seeker: { name: string | null; phone: string } | null };

const STATUS: Record<Enquiry["status"], { label: string; v: "new" | "active" | "pending" | "neutral" | "rejected" }> = {
  sent: { label: "New", v: "new" }, viewed: { label: "Viewed", v: "neutral" }, responded: { label: "Responded", v: "active" },
  visit_scheduled: { label: "Visit Scheduled", v: "pending" }, closed: { label: "Closed", v: "neutral" }, declined: { label: "Declined", v: "rejected" },
};

function received(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const yest = new Date(Date.now() - 86400000);
  const time = d.toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
  if (d.toDateString() === today.toDateString()) return `Today, ${time}`;
  if (d.toDateString() === yest.toDateString()) return `Yesterday, ${time}`;
  return `${d.toLocaleDateString("en-IN", { day: "numeric", month: "short" })}, ${time}`;
}

export function EnquiryCard({ e, onStatus, onSchedule }: { e: OwnerEnquiry; onStatus: (s: Enquiry["status"]) => void; onSchedule: () => void }) {
  const name = e.seeker?.name ?? "A seeker";
  const title = e.property ? `${bhkLabel(e.property.bhkType).replace(" ", "")} ${titleCase(e.property.locality)}` : "your property";
  const phone = e.seeker?.phone ?? "";
  return (
    <article className="card p-4 lg:p-5">
      <div className="flex items-start justify-between gap-3">
        <h3 className="font-sans text-base font-semibold lg:text-base">{name} {e.channel === "visit" || e.status === "visit_scheduled" ? "wants to visit" : "enquired about"} your {title}</h3>
        <Badge variant={STATUS[e.status].v} icon={false}>{STATUS[e.status].label}</Badge>
      </div>
      <div className="mt-2 space-y-1 text-sm text-text-secondary">
        <div>📞 {phone ? maskPhone(phone) : "—"} (Verified) • {e.seekerProfile?.occupation ?? "—"}</div>
        <div>{e.seekerProfile?.household} • Budget: {e.seekerProfile?.budget} • Move: {e.seekerProfile?.moveIn}</div>
        {e.message && <div className="text-text-primary">Enquiry: &ldquo;{e.message}&rdquo;</div>}
        <div>📅 Received: {received(e.createdAt)}</div>
        {e.visitDate && <div className="font-medium text-primary">🗓️ Visit: {new Date(e.visitDate).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" })}{e.visitTime ? `, ${e.visitTime}` : ""}</div>}
      </div>
      <div className="mt-4 flex flex-wrap gap-2">
        <a href={waLink(phone, `Hi ${name.split(" ")[0]}, thanks for your interest in my ${title} on FlatFinder.`)} target="_blank" rel="noopener noreferrer" onClick={() => e.status === "sent" && onStatus("responded")} className="btn btn-sm bg-[#25D366] px-3 text-white hover:bg-[#1ebe5b]"><SocialIcon name="WhatsApp" className="h-4 w-4" /> WhatsApp</a>
        <a href={`tel:+91${phone}`} onClick={() => e.status === "sent" && onStatus("responded")} className="btn-secondary btn-sm"><Phone className="h-4 w-4" /> Call</a>
        <button onClick={onSchedule} className="btn-ghost btn-sm border border-primary/20"><CalendarDays className="h-4 w-4" /> Schedule Visit</button>
        {!["closed", "declined"].includes(e.status) && <button onClick={() => onStatus("declined")} className="btn-ghost btn-sm text-error hover:bg-error-light"><X className="h-4 w-4" /> Decline</button>}
      </div>
    </article>
  );
}
