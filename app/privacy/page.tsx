import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy Policy" };

export default function Page() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-16">
      <h1>Privacy Policy</h1>
      <div className="mt-6 space-y-4 text-text-secondary">
        <p>We collect your name, phone number and a password (stored only as a secure hash) for your account and, optionally, your email. Owner phone numbers are shown only to logged-in users, and owners can choose WhatsApp-only contact.</p>
        <p>We use cookies for login sessions and analytics (GA4, Microsoft Clarity). We never sell your personal data. To delete your account, email privacy@flatfinder.in.</p>
      </div>
    </div>
  );
}
