"use client";
import { useState } from "react";
import { api } from "@/lib/client-api";
import { toast } from "@/components/shared/Toast";
import { useAuthStore } from "@/store/useAuthStore";
import { waLink, whatsappEnquiryText } from "@/lib/whatsapp";
import type { Property } from "@/lib/types";

interface Contact { name: string | null; phone: string | null; whatsapp: string }

/**
 * Contact gating: every action requires login; the owner's number is only
 * returned by /api/enquiries once the enquiry is recorded.
 */
export function useContactOwner(p: Pick<Property, "id" | "bhkType" | "locality" | "ref">) {
  const requireAuth = useAuthStore((s) => s.requireAuth);
  const [contact, setContact] = useState<Contact | null>(null);
  const [busy, setBusy] = useState(false);

  async function enquire(channel: "whatsapp" | "call" | "visit" | "form", extra: { message?: string; visitDate?: string; visitTime?: string } = {}) {
    setBusy(true);
    try {
      const r = await api<{ contact: Contact }>("/api/enquiries", {
        method: "POST",
        json: { propertyId: p.id, channel, message: extra.message ?? whatsappEnquiryText(p), visitDate: extra.visitDate, visitTime: extra.visitTime },
      });
      setContact(r.contact);
      return r.contact;
    } catch (e) {
      toast((e as Error).message, "error");
      return null;
    } finally { setBusy(false); }
  }

  return {
    contact,
    busy,
    whatsapp: () => requireAuth(async () => {
      // Open the tab synchronously (inside the click) so popup blockers allow it.
      const tab = window.open("about:blank", "_blank");
      const c = await enquire("whatsapp");
      if (!c) return tab?.close();
      const href = waLink(c.whatsapp, whatsappEnquiryText(p));
      if (tab) tab.location.href = href; else window.location.href = href;
    }),
    call: () => requireAuth(async () => {
      const c = await enquire("call");
      if (!c) return;
      if (!c.phone) return toast("This owner prefers WhatsApp — tap WhatsApp to message them.", "info");
      window.location.href = `tel:+91${c.phone}`;
    }),
    scheduleVisit: async (visitDate: string, visitTime: string) => {
      const day = new Date(`${visitDate}T00:00:00`).toLocaleDateString("en-IN", { weekday: "short", day: "numeric", month: "short" });
      const h = Number(visitTime.slice(0, 2));
      const slot = `${h % 12 || 12} ${h < 12 ? "AM" : "PM"}`;
      const c = await enquire("visit", { visitDate, visitTime, message: `I'd like to visit on ${day} at ${slot}.` });
      if (c) toast("Visit request sent to the owner 📅", "success");
      return !!c;
    },
    requireAuth,
  };
}
