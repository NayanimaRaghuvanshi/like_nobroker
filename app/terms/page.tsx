import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms & Conditions" };

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1>Terms & Conditions</h1>
      <div className="mt-6 space-y-4 text-text-secondary">
        <p>By using FlatFinder you agree to provide accurate information, post only properties you own or are authorised to rent, and not use the platform for brokerage.</p>
        <p>FlatFinder is a marketplace and is not a party to rental agreements between owners and tenants. Paid plans renew automatically until cancelled and can be cancelled at any time from your dashboard.</p>
        <p>We may remove listings that violate these terms, including listings with stock photos, misleading information or posted by brokers.</p>
      </div>
    </div>
  );
}
