/** WhatsApp helpers. Click-to-chat links on the client; Business API (Gupshup/Interakt) for notifications. */
import { bhkLabel } from "./constants";
import type { Property } from "./types";
import { titleCase } from "./utils";

export function whatsappEnquiryText(p: Pick<Property, "bhkType" | "locality" | "ref">) {
  return `Hi, I'm interested in your ${bhkLabel(p.bhkType).replace(" ", "")} in ${titleCase(p.locality)} listed on FlatFinder (Ref: ${p.ref})`;
}

export function waLink(phone: string, text: string) {
  return `https://wa.me/91${phone.replace(/\D/g, "").slice(-10)}?text=${encodeURIComponent(text)}`;
}

export function shareOnWhatsAppLink(url: string, text: string) {
  return `https://wa.me/?text=${encodeURIComponent(`${text} ${url}`)}`;
}
