import type { Metadata } from "next";
import Link from "next/link";
import { PricingTable } from "@/components/shared/PricingTable";
import { SEEKER_PLANS } from "@/lib/constants";

export const metadata: Metadata = { title: "Seeker Plans & Pricing", description: "Contact more owners, get unlimited search alerts and early access to new listings." };

const FAQS: [string, string][] = [
  ["Can I cancel anytime?", "Yes — cancel from your dashboard whenever you like. You keep access until the end of the current billing period."],
  ["What counts as an owner contact?", "Each new property you WhatsApp, call or request a visit for counts once. Re-messaging the same owner is free."],
  ["What is early access?", "Paid members see new listings up to 24 hours before they appear in public search."],
  ["Do you charge brokerage?", "Never. FlatFinder plans are optional subscriptions — there is no brokerage or commission on any rental."],
];

export default function Page() {
  return (
    <div className="container-ff section">
      <div className="text-center">
        <h1>Plans for Home Seekers</h1>
        <p className="mt-3 text-text-secondary">Find your home faster with more contacts, alerts and early access. <Link href="/pricing/owners" className="text-primary hover:underline">Own a property?</Link></p>
      </div>
      <PricingTable plans={SEEKER_PLANS} audience="seekers" faqs={FAQS} />
    </div>
  );
}
