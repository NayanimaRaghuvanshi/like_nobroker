import type { Metadata } from "next";

export const metadata: Metadata = { title: "About FlatFinder" };

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1>About FlatFinder</h1>
      <div className="mt-6 space-y-4 text-text-secondary">
        <p>FlatFinder is India&apos;s zero-brokerage rental marketplace. We connect tenants directly with verified property owners across Bangalore, Mumbai, Delhi NCR, Pune, Hyderabad and Chennai.</p>
        <p>Every listing is reviewed by our team, photos must be real, and owners are phone-verified — so you can rent with confidence and keep the brokerage in your pocket.</p>
        <h2 id="careers" className="pt-6 text-2xl text-text-primary">Careers</h2>
        <p>We are a small, product-focused team hiring engineers, designers and city operations managers. Write to careers@flatfinder.in.</p>
      </div>
    </div>
  );
}
