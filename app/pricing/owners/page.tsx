import type { Metadata } from "next";
import Link from "next/link";
import { PricingTable } from "@/components/shared/PricingTable";
import { OWNER_PLANS } from "@/lib/constants";

export const metadata: Metadata = { title: "Owner Plans & Pricing", description: "List your property for free or upgrade for featured placement, boosts and analytics." };

const FAQS: [string, string][] = [
  ["Can I cancel anytime?", "Yes. Cancel from your dashboard at any time — your plan stays active until the end of the billing period and you won't be charged again."],
  ["What happens to my listings if I downgrade?", "Your listings stay online. If you have more active listings than the new plan allows, the most recent ones stay active and the rest are paused until you upgrade or deactivate others."],
  ["Is posting really free?", "Yes. The Free plan lets you list one property with 5 photos and receive unlimited enquiries — no brokerage, ever."],
  ["What does Boost do?", "Boosted listings appear at the top of search results with a Featured badge. Premium plans auto-boost every 3 days."],
];

export default function Page() {
  return (
    <div className="container-ff section">
      <div className="text-center">
        <h1>Plans for Property Owners</h1>
        <p className="mt-3 text-text-secondary">Rent out faster with featured placement, boosts and detailed analytics. <Link href="/pricing/seekers" className="text-primary hover:underline">Looking for a home?</Link></p>
      </div>
      <PricingTable plans={OWNER_PLANS} audience="owners" faqs={FAQS} />
    </div>
  );
}
