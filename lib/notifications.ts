import "server-only";
/**
 * Notification dispatch (WhatsApp via Gupshup/Interakt, email via Resend/SES,
 * push via FCM). Without provider keys, messages are logged to the server console.
 */
type Channel = "whatsapp" | "email" | "push" | "in_app";

export const TEMPLATES = {
  alertMatch: (bhk: string, locality: string, rent: string) => `New ${bhk} in ${locality} ${rent} — matches your alert!`,
  enquirySent: (owner: string, title: string) => `Enquiry sent to ${owner} for ${title}`,
  enquiryReceived: (seeker: string, title: string) => `${seeker} wants to visit your ${title} — Tap to respond`,
  ownerResponded: (owner: string) => `${owner} responded to your enquiry`,
  visitScheduled: (when: string) => `Visit confirmed: ${when}`,
  visitReminder: () => "Your property visit is in 1 hour",
  listingVerified: () => "Your listing is now verified ✅",
  listingExpiring: () => "Your listing expires in 3 days — renew?",
};

export async function notify(userId: string, channels: Channel[], message: string) {
  if (process.env.NODE_ENV !== "test") console.info(`[notify] ${userId} via ${channels.join("+")}: ${message}`);
}
