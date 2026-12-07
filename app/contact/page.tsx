import type { Metadata } from "next";

export const metadata: Metadata = { title: "Contact Us" };

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1>Contact Us</h1>
      <div className="mt-6 space-y-4 text-text-secondary">
        <p>We usually respond within a few hours, 9 AM – 9 PM IST, all days.</p>
        <ul className="space-y-2"><li>📧 support@flatfinder.in</li><li>💬 WhatsApp: +91 80000 00000</li><li>🏢 FlatFinder, 4th Block, Koramangala, Bangalore 560034</li></ul>
        <h2 id="help" className="pt-6 text-2xl text-text-primary">Help Center</h2>
        <p>Common questions about posting, verification, payments and safety are answered on our pricing pages and in the blog. For anything else, email us and include your listing reference (FF-XXXX).</p>
      </div>
    </div>
  );
}
