"use client";
import { useState } from "react";
import { CalendarDays, Lock, Phone } from "lucide-react";
import { SocialIcon } from "@/components/shared/Social";
import { ScheduleVisitModal } from "@/components/dashboard/ScheduleVisitModal";
import { useContactOwner } from "./useContactOwner";
import { useAuthStore } from "@/store/useAuthStore";
import type { Property } from "@/lib/types";
import { formatPhone } from "@/lib/utils";

export interface OwnerSummary { name: string; listings: number; verified: boolean; responseTime: string }

export function ContactCard({ p, owner }: { p: Property; owner: OwnerSummary }) {
  const user = useAuthStore((s) => s.user);
  const c = useContactOwner(p);
  const [visit, setVisit] = useState(false);
  return (
    <>
      <div className="rounded-xl border border-border bg-surface p-6 shadow-lg">
        <div className="flex items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary-light text-lg font-semibold text-primary">
            {owner.name.split(" ").map((w) => w[0]).join("").slice(0, 2)}
          </span>
          <div>
            <div className="font-semibold">{owner.name}</div>
            <div className="text-xs text-text-secondary">Owner</div>
          </div>
        </div>
        <ul className="mt-4 space-y-1.5 text-sm text-text-secondary">
          {owner.verified && <li>✅ Phone Verified</li>}
          <li>🏠 {owner.listings} Listing{owner.listings === 1 ? "" : "s"} on FlatFinder</li>
          <li>📊 Responds in {owner.responseTime}</li>
        </ul>
        {c.contact?.phone && <p className="mt-3 rounded-lg bg-success-light px-3 py-2 text-sm font-medium text-success">📞 {formatPhone(c.contact.phone)}</p>}
        <div className="mt-5 space-y-2.5">
          <button onClick={c.whatsapp} disabled={c.busy} className="btn-accent w-full"><SocialIcon name="WhatsApp" className="h-5 w-5" /> WhatsApp Owner</button>
          <button onClick={c.call} disabled={c.busy} className="btn-secondary w-full"><Phone className="h-4 w-4" /> Call Owner</button>
          <button onClick={() => c.requireAuth(() => setVisit(true))} className="btn-ghost w-full"><CalendarDays className="h-4 w-4" /> Schedule Visit</button>
        </div>
        {!user && <p className="mt-4 flex items-center justify-center gap-1.5 text-xs text-text-secondary"><Lock className="h-3.5 w-3.5" /> Login to see contact</p>}
        <p className="mt-4 border-t border-border pt-3 text-center text-xs text-text-muted">Ref: {p.ref} · Zero brokerage</p>
      </div>
      <ScheduleVisitModal open={visit} onClose={() => setVisit(false)} onConfirm={c.scheduleVisit} />
    </>
  );
}

export function MobileContactBar({ p }: { p: Property }) {
  const c = useContactOwner(p);
  return (
    <div className="fixed inset-x-0 bottom-0 z-50 grid h-16 grid-cols-2 border-t border-border bg-surface shadow-lg pb-[env(safe-area-inset-bottom)] xl:hidden">
      <button onClick={c.whatsapp} className="flex items-center justify-center gap-2 bg-accent font-semibold text-white"><SocialIcon name="WhatsApp" className="h-5 w-5" /> WhatsApp</button>
      <button onClick={c.call} className="flex items-center justify-center gap-2 bg-primary font-semibold text-white"><Phone className="h-5 w-5" /> Call</button>
    </div>
  );
}
